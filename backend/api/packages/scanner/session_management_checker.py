import re
from pathlib import Path


class SessionManagementChecker:
    """
    Checks Python session management weaknesses that can lead
    to account takeover or persistent unauthorized access.
    """

    SESSION_FILE_GLOBS = ("*.py",)
    SKIP_PATH_HINTS = ("venv", ".venv", "__pycache__", "site-packages", "/dist/")

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        root = Path(code_path)
        if not root.exists():
            return findings

        for glob in self.SESSION_FILE_GLOBS:
            for file in root.rglob(glob):
                if not file.is_file():
                    continue
                norm = str(file).replace("\\", "/")
                if any(skip in norm for skip in self.SKIP_PATH_HINTS):
                    continue
                try:
                    source = file.read_text(errors="replace")
                except Exception:
                    continue

                findings.extend(
                    self._scan_python_file(
                        source=source,
                        filepath=str(file.relative_to(root)),
                        scan_id=scan_id,
                    )
                )

        return findings

    def _scan_python_file(self, source: str, filepath: str, scan_id: str) -> list:
        findings = []
        lines = source.splitlines()

        for i, line in enumerate(lines):
            stripped = line.strip()
            if not stripped or stripped.startswith("#"):
                continue

            # 1) Weak hardcoded secret key.
            match = re.search(
                r"(SECRET_KEY|secret_key)\s*=\s*[\"']([^\"']{1,64})[\"']",
                line,
            )
            if match:
                secret = match.group(2)
                if len(secret) < 32 and "changeme" not in secret.lower():
                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": "Weak Session Secret",
                            "severity": "critical",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": f"SECRET_KEY appears short ({len(secret)} chars)",
                            "description": (
                                "Session signing secret appears weak/short and may be brute-forced."
                            ),
                            "quick_fix": (
                                "Use strong random secrets (e.g. secrets.token_hex(32)) and "
                                "load via secure environment/config management."
                            ),
                            "attack_worked": True,
                            "owasp_category": "A07:2021 - Identification and Authentication Failures",
                            "tool_source": "session_checker",
                        }
                    )

            # 2) Logout not clearing session.
            if re.search(r"def\s+logout\s*\(", line):
                context = "\n".join(lines[i : min(i + 20, len(lines))])
                if not re.search(
                    r"session\.(clear|pop|delete|flush|invalidate|remove)",
                    context,
                    re.IGNORECASE,
                ):
                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": "Session Not Invalidated on Logout",
                            "severity": "high",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": "logout() does not clearly invalidate session",
                            "description": (
                                "Logout handler appears to omit server-side session invalidation."
                            ),
                            "quick_fix": (
                                "Clear/rotate session state on logout and remove auth cookies."
                            ),
                            "attack_worked": True,
                            "owasp_category": "A07:2021 - Identification and Authentication Failures",
                            "tool_source": "session_checker",
                        }
                    )

            # 3) Session fixation: setting logged-in user without rotation hints.
            if re.search(r"session\[[\"']user[\"']\]\s*=", line, re.IGNORECASE):
                context = "\n".join(lines[max(0, i - 4) : min(i + 10, len(lines))])
                has_rotation = re.search(
                    r"(regenerate|rotate|new_session|cycle_key|flush)",
                    context,
                    re.IGNORECASE,
                )
                if not has_rotation:
                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": "Session Fixation Risk",
                            "severity": "high",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": stripped[:180],
                            "description": (
                                "Session user assignment appears without session ID/key rotation."
                            ),
                            "quick_fix": (
                                "Rotate session identifier immediately after authentication."
                            ),
                            "attack_worked": True,
                            "owasp_category": "A07:2021 - Identification and Authentication Failures",
                            "tool_source": "session_checker",
                        }
                    )

        return findings
