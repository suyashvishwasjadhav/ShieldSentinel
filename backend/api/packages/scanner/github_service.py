import os
import subprocess
from pathlib import Path
import logging
import shutil
import re
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

SUPPORTED_EXTENSIONS = {
    ".py", ".js", ".ts", ".jsx", ".tsx",
    ".java", ".php", ".go", ".rb", ".cs",
    ".cpp", ".c", ".rs", ".kt", ".swift",
    ".html", ".css", ".json", ".yaml",
    ".yml", ".env", ".md", ".sh", ".bash",
    ".toml", ".ini", ".cfg", ".conf",
    ".dockerfile", ".tf",
}

SUPPORTED_FILENAMES = {
    "Dockerfile", ".gitignore",
    "requirements.txt", "package.json",
    "pom.xml", "build.gradle",
    "Gemfile", "go.mod", "Cargo.toml",
    ".env.example",
}

SKIP_DIRS = {
    ".git", "node_modules", "__pycache__",
    "venv", ".venv", "dist", "build",
    "target", ".gradle", "vendor",
    "coverage", ".nyc_output",
}

MAX_FILE_SIZE = 500 * 1024   # 500KB
MAX_FILES     = 1500
REPO_PATH_RE = re.compile(
    r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$"
)


class GitHubService:
    @staticmethod
    def normalize_github_repo_url(repo_url: str) -> tuple[str, str]:
        raw = (repo_url or "").strip()
        if not raw:
            raise ValueError("Repository URL is required")

        # Support plain owner/repo input.
        if "://" not in raw and raw.count("/") == 1 and "github.com" not in raw:
            repo_path = raw
            normalized = f"https://github.com/{repo_path}"
        else:
            candidate = raw
            if "://" not in candidate:
                candidate = f"https://{candidate}"

            parsed = urlparse(candidate)
            host = parsed.netloc.lower().split(":")[0]
            if host not in {"github.com", "www.github.com"}:
                raise ValueError("Only GitHub repositories are supported")

            path = parsed.path.strip("/")
            if path.endswith(".git"):
                path = path[:-4]
            parts = [p for p in path.split("/") if p]
            if len(parts) < 2:
                raise ValueError("URL must be github.com/owner/repo")
            repo_path = f"{parts[0]}/{parts[1]}"
            normalized = f"https://github.com/{repo_path}"

        if not REPO_PATH_RE.match(repo_path):
            raise ValueError("Invalid GitHub repository format")

        return normalized, repo_path

    @classmethod
    def to_clone_url(cls, repo_url: str) -> str:
        normalized, _ = cls.normalize_github_repo_url(repo_url)
        return f"{normalized}.git"

    def clone_repo(
        self, repo_url: str, session_id: str
    ) -> dict:
        clone_dir = (
            f"/tmp/shieldsentinel/ide/{session_id}"
        )
        if os.path.isdir(clone_dir):
            shutil.rmtree(clone_dir, ignore_errors=True)
        os.makedirs(clone_dir, exist_ok=True)
        git_url = self.to_clone_url(repo_url)

        result = subprocess.run(
            [
                "git", 
                "-c", "credential.helper=", 
                "clone",
                "--depth=1",
                "--single-branch",
                "--filter=blob:none",
                git_url,
                clone_dir,
            ],
            capture_output=True,
            text=True,
            timeout=120,
            env={
                **os.environ, 
                "GIT_TERMINAL_PROMPT": "0",
                "GIT_ASKPASS": "true", # Forces failure if authentication is needed
                "GIT_SSH_COMMAND": "ssh -o BatchMode=yes" # Same for SSH
            }
        )

        if result.returncode != 0:
            err = result.stderr or ""
            if "Authentication failed" in err or "Username for" in err:
                msg = "This repository seems to be private or requires authentication. Please make it public or use an authorized URL."
            else:
                msg = f"Git clone failed: {err[:200]}"
            raise RuntimeError(msg)

        file_tree     = self._build_tree(clone_dir)
        file_contents = self._index_files(clone_dir)

        return {
            "clone_path":    clone_dir,
            "file_tree":     file_tree,
            "file_contents": file_contents,
        }

    def _build_tree(self, root: str) -> list:
        root_path = Path(root)

        def build_node(path: Path) -> dict:
            rel = str(path.relative_to(root_path))
            node = {
                "name":      path.name,
                "path":      rel,
                "type":
                    "directory"
                    if path.is_dir()
                    else "file",
                "extension":
                    path.suffix.lower()
                    if path.is_file() else None,
            }
            if path.is_dir():
                children = []
                try:
                    for item in sorted(
                        path.iterdir(),
                        key=lambda p: (
                            p.is_file(), p.name
                        ),
                    ):
                        if item.name in SKIP_DIRS:
                            continue
                        if item.name.startswith(".") \
                           and item.name not in {
                               ".env",
                               ".gitignore",
                               ".env.example",
                           }:
                            continue
                        children.append(
                            build_node(item)
                        )
                except PermissionError:
                    pass
                node["children"] = children
            return node

        tree = []
        for item in sorted(
            root_path.iterdir(),
            key=lambda p: (p.is_file(), p.name),
        ):
            if item.name in SKIP_DIRS:
                continue
            if item.name == ".git":
                continue
            tree.append(build_node(item))
        return tree

    def _index_files(self, root: str) -> dict:
        root_path = Path(root)
        contents  = {}
        count     = 0

        for f in root_path.rglob("*"):
            if count >= MAX_FILES:
                break
            if not f.is_file():
                continue
            if f.name.startswith("._"): # Skip macOS metadata files
                continue
            if any(s in f.parts for s in SKIP_DIRS):
                continue

            ok = (
                f.suffix.lower() in
                SUPPORTED_EXTENSIONS or
                f.name in SUPPORTED_FILENAMES
            )
            if not ok:
                continue

            try:
                size = f.stat().st_size
                if size > MAX_FILE_SIZE:
                    continue
                content = f.read_text(
                    encoding="utf-8",
                    errors="replace",
                ).replace("\u0000", "") # Strip null bytes for JSONB compatibility
                rel = str(f.relative_to(root_path))
                contents[rel] = content
                count += 1
            except Exception:
                continue

        return contents
