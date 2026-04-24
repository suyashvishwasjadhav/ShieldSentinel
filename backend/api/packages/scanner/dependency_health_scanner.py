import json
import re
from datetime import datetime, timezone
from pathlib import Path

import requests


class DependencyHealthScanner:
    """
    Detects dependency health risks beyond CVEs:
    - likely typosquatting names
    - abandoned packages based on release activity
    """

    TYPOSQUAT_MAP = {
        # npm
        "requets": "requests",
        "lodahs": "lodash",
        "expres": "express",
        "reacts": "react",
        "axois": "axios",
        "moemnt": "moment",
        "wepack": "webpack",
        # pypi
        "requestes": "requests",
        "djano": "django",
        "flaskk": "flask",
        "nump": "numpy",
        "pandsa": "pandas",
    }

    MAX_PACKAGES_PER_ECOSYSTEM = 40
    ABANDONED_DAYS = 730
    REQUEST_TIMEOUT_SECONDS = 6

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        root = Path(code_path)
        if not root.exists():
            return findings

        # npm
        for pkg_file in root.rglob("package.json"):
            if "node_modules" in str(pkg_file):
                continue
            findings.extend(
                self._scan_package_json(pkg_file, root, scan_id)
            )

        # python requirements
        for req_file in root.rglob("requirements*.txt"):
            if "site-packages" in str(req_file):
                continue
            findings.extend(
                self._scan_requirements(req_file, root, scan_id)
            )

        return findings

    def _scan_package_json(self, file: Path, root: Path, scan_id: str) -> list:
        findings = []
        try:
            data = json.loads(file.read_text(errors="replace"))
        except Exception:
            return findings

        deps = {
            **data.get("dependencies", {}),
            **data.get("devDependencies", {}),
            **data.get("optionalDependencies", {}),
        }
        filepath = str(file.relative_to(root))

        for pkg_name in list(deps.keys())[: self.MAX_PACKAGES_PER_ECOSYSTEM]:
            findings.extend(
                self._check_typosquat(pkg_name, filepath, scan_id)
            )
            findings.extend(
                self._check_npm_abandonment(pkg_name, filepath, scan_id)
            )

        return findings

    def _scan_requirements(self, file: Path, root: Path, scan_id: str) -> list:
        findings = []
        try:
            lines = file.read_text(errors="replace").splitlines()
        except Exception:
            return findings

        packages = []
        for line in lines:
            line = line.strip()
            if not line or line.startswith("#") or line.startswith("-"):
                continue
            name = re.split(r"[<>=!~]", line)[0].strip()
            if name:
                packages.append(name)

        filepath = str(file.relative_to(root))
        for pkg_name in packages[: self.MAX_PACKAGES_PER_ECOSYSTEM]:
            findings.extend(
                self._check_typosquat(pkg_name, filepath, scan_id)
            )
            findings.extend(
                self._check_pypi_abandonment(pkg_name, filepath, scan_id)
            )

        return findings

    def _check_typosquat(self, pkg_name: str, filepath: str, scan_id: str) -> list:
        typo_target = self.TYPOSQUAT_MAP.get(pkg_name.lower())
        if not typo_target:
            return []

        return [
            {
                "scan_id": scan_id,
                "vuln_type": "Potential Typosquatting Package",
                "severity": "critical",
                "file_path": filepath,
                "evidence": f"'{pkg_name}' looks similar to '{typo_target}'",
                "description": (
                    f"Package '{pkg_name}' may be a typo of '{typo_target}'. "
                    "Typosquatting packages are frequently used for supply-chain compromise."
                ),
                "quick_fix": f"Verify intent and replace with '{typo_target}' if accidental.",
                "attack_worked": True,
                "owasp_category": "A06:2021 - Vulnerable and Outdated Components",
                "tool_source": "dependency_health",
            }
        ]

    def _check_npm_abandonment(self, pkg_name: str, filepath: str, scan_id: str) -> list:
        try:
            resp = requests.get(
                f"https://registry.npmjs.org/{pkg_name}",
                timeout=self.REQUEST_TIMEOUT_SECONDS,
            )
            if resp.status_code != 200:
                return []
            data = resp.json()
            modified = (data.get("time") or {}).get("modified")
            if not modified:
                return []
            last_update = datetime.fromisoformat(modified.replace("Z", "+00:00"))
            days_old = (datetime.now(timezone.utc) - last_update).days
            if days_old <= self.ABANDONED_DAYS:
                return []
        except Exception:
            return []

        return [
            {
                "scan_id": scan_id,
                "vuln_type": "Abandoned npm Package",
                "severity": "medium",
                "file_path": filepath,
                "evidence": f"{pkg_name}: last update ~{days_old} days ago",
                "description": (
                    f"'{pkg_name}' appears unmaintained for over "
                    f"{days_old // 365} years, increasing patch/response risk."
                ),
                "quick_fix": "Evaluate actively maintained alternatives or pin with additional controls.",
                "attack_worked": False,
                "owasp_category": "A06:2021 - Vulnerable and Outdated Components",
                "tool_source": "dependency_health",
            }
        ]

    def _check_pypi_abandonment(self, pkg_name: str, filepath: str, scan_id: str) -> list:
        try:
            resp = requests.get(
                f"https://pypi.org/pypi/{pkg_name}/json",
                timeout=self.REQUEST_TIMEOUT_SECONDS,
            )
            if resp.status_code != 200:
                return []
            data = resp.json()
            releases = data.get("releases") or {}
            latest_upload = None
            for _, release_files in releases.items():
                if not release_files:
                    continue
                for item in release_files:
                    t = item.get("upload_time_iso_8601") or item.get("upload_time")
                    if not t:
                        continue
                    normalized = t.replace("Z", "+00:00")
                    try:
                        parsed = datetime.fromisoformat(normalized)
                    except Exception:
                        continue
                    if latest_upload is None or parsed > latest_upload:
                        latest_upload = parsed
            if latest_upload is None:
                return []
            days_old = (datetime.now(timezone.utc) - latest_upload.astimezone(timezone.utc)).days
            if days_old <= self.ABANDONED_DAYS:
                return []
        except Exception:
            return []

        return [
            {
                "scan_id": scan_id,
                "vuln_type": "Abandoned PyPI Package",
                "severity": "medium",
                "file_path": filepath,
                "evidence": f"{pkg_name}: last release ~{days_old} days ago",
                "description": (
                    f"'{pkg_name}' appears unmaintained for over "
                    f"{days_old // 365} years, increasing long-term security risk."
                ),
                "quick_fix": "Review package health and migrate to maintained alternatives where feasible.",
                "attack_worked": False,
                "owasp_category": "A06:2021 - Vulnerable and Outdated Components",
                "tool_source": "dependency_health",
            }
        ]
