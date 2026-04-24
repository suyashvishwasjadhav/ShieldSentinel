import re
from pathlib import Path


class LoggingSecurityChecker:
    """
    Finds sensitive data exposure through logs and debug output.
    """

    SCAN_EXTENSIONS = {".py", ".js", ".ts", ".java", ".php", ".go", ".rb"}
    SKIP_PATH_HINTS = ("node_modules", "__pycache__", "/dist/", "/build/", "/coverage/")

    SENSITIVE_LOG_PATTERNS = {
        (
            r"(log|logger|logging|print)\s*[\.\(].*"
            r"(password|passwd|pwd)"
        ): (
            "Password in Log",
            "critical",
            "Password appears logged in plaintext, creating severe credential exposure risk.",
        ),
        (
            r"(log|logger|print)\s*[\.\(].*"
            r"(api_key|apikey|api\.key|secret_key|auth_token)"
        ): (
            "API Key/Secret in Log",
            "critical",
            "API key/secret appears logged and may be reused by anyone with log access.",
        ),
        (
            r"(log|logger|print)\s*[\.\(].*"
            r"(credit\.card|card\.number|cvv|ssn|social\.security|passport)"
        ): (
            "PII/Financial Data in Log",
            "critical",
            "PII or regulated financial identifiers appear logged.",
        ),
        (
            r"(log|logger|print)\s*[\.\(].*"
            r"(request\.body|req\.body|request\.data)"
        ): (
            "Full Request Body Logged",
            "high",
            "Request body logging may expose credentials/tokens/personal data.",
        ),
        (
            r"(log|logger|print)\s*[\.\(].*"
            r"(Authorization|Bearer\s+[a-zA-Z0-9\-_\.]+)"
        ): (
            "Authorization Header Logged",
            "critical",
            "Authorization data appears in logs and may enable account/session takeover.",
        ),
        (
            r"(log|logger|print)\s*[\.\(].*"
            r"(private\.key|-----BEGIN|certificate)"
        ): (
            "Private Key/Certificate in Log",
            "critical",
            "Cryptographic material appears logged.",
        ),
        (
            r"console\.(log|info|debug|error)\s*\(.*"
            r"(password|token|secret|key|auth)"
        ): (
            "Sensitive Data in console.log (Frontend)",
            "high",
            "Browser console output contains sensitive authentication/security data.",
        ),
    }

    SAFE_LOG_HINTS = ("sanitize", "redact", "masked", "mask_", "obfuscate", "***")

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        root = Path(code_path)
        if not root.exists():
            return findings

        for file in root.rglob("*"):
            if not file.is_file() or file.suffix.lower() not in self.SCAN_EXTENSIONS:
                continue

            normalized = str(file).replace("\\", "/")
            if any(skip in normalized for skip in self.SKIP_PATH_HINTS):
                continue

            try:
                source = file.read_text(errors="replace")
            except Exception:
                continue

            lines = source.splitlines()
            filepath = str(file.relative_to(root))

            for idx, line in enumerate(lines):
                stripped = line.strip()
                if not stripped or stripped.startswith(("#", "//", "/*", "*", "--")):
                    continue

                window = "\n".join(lines[max(0, idx - 1) : min(len(lines), idx + 2)]).lower()

                for pattern, (vuln_type, severity, desc) in self.SENSITIVE_LOG_PATTERNS.items():
                    if not re.search(pattern, line, re.IGNORECASE):
                        continue

                    if any(hint in window for hint in self.SAFE_LOG_HINTS):
                        continue

                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": vuln_type,
                            "severity": severity,
                            "file_path": filepath,
                            "line_number": idx + 1,
                            "evidence": stripped[:180],
                            "description": desc,
                            "quick_fix": (
                                "Remove sensitive values from logs. "
                                "Log only non-sensitive identifiers and apply redaction."
                            ),
                            "attack_worked": True,
                            "owasp_category": "A02:2021 - Cryptographic Failures",
                            "tool_source": "logging_checker",
                        }
                    )
                    break

        return findings
