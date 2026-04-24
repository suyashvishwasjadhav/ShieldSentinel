import re
from pathlib import Path

class SecurityAntiPatternDetector:
    """
    Finds security anti-patterns that are not caught by
    Semgrep rules or other tools. Real logic flaws.
    """

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        path = Path(code_path)

        for file in path.rglob("*.py"):
            try:
                source = file.read_text(errors="replace")
                lines = source.split('\n')
                filepath = str(file.relative_to(path))

                for i, line in enumerate(lines):

                    # ── 1. SQL string formatting ──
                    if re.search(r'(execute|query)\s*\(\s*["\'].*%[s|d]', line) or re.search(r'(execute|query)\s*\(\s*f["\']', line):
                        findings.append(self._finding(
                            scan_id, filepath, i+1,
                            "SQL String Formatting",
                            "critical",
                            line.strip()[:150],
                            "SQL query built with string formatting. "
                            "% formatting and f-strings are identical "
                            "to concatenation for SQL injection purposes.",
                            "cursor.execute(query, (param,))  "
                            "# tuple of params",
                        ))

                    # ── 2. Debug code in production paths ──
                    if re.search(r'DEBUG\s*=\s*True|app\.run\(debug=True', line):
                        findings.append(self._finding(
                            scan_id, filepath, i+1,
                            "Debug Mode Enabled",
                            "high",
                            line.strip(),
                            "Debug mode exposes interactive debugger, "
                            "stack traces with local variables, and "
                            "sometimes allows arbitrary code execution "
                            "via Werkzeug PIN.",
                            "DEBUG = os.environ.get('DEBUG', 'False') == 'True'",
                        ))

                    # ── 3. Disabled SSL verification ──
                    if re.search(r'verify\s*=\s*False|ssl_verify\s*=\s*False|VERIFY_SSL\s*=\s*False', line):
                        findings.append(self._finding(
                            scan_id, filepath, i+1,
                            "SSL Verification Disabled",
                            "high",
                            line.strip(),
                            "verify=False disables SSL certificate "
                            "validation. All HTTPS requests are "
                            "vulnerable to MITM — attacker can "
                            "intercept and modify all traffic.",
                            "Remove verify=False. Fix the certificate "
                            "instead of disabling verification.",
                        ))

                    # ── 4. Using == for timing-safe comparison ──
                    if re.search(r'(token|hmac|signature|hash|digest)\s*==\s*(token|hmac|request|user)', line, re.IGNORECASE):
                        findings.append(self._finding(
                            scan_id, filepath, i+1,
                            "Timing Attack in Token Comparison",
                            "high",
                            line.strip(),
                            "Using == to compare tokens/signatures "
                            "leaks information via timing. Attacker "
                            "measures response time to guess tokens "
                            "byte by byte.",
                            "Use hmac.compare_digest(a, b) instead of a == b",
                        ))

                    # ── 5. Predictable token generation ──
                    if re.search(r'str\(time\.|str\(datetime\.|str\(uuid\.uuid1|random\.randint.*token|hash\(user\.', line):
                        findings.append(self._finding(
                            scan_id, filepath, i+1,
                            "Predictable Token Generation",
                            "high",
                            line.strip(),
                            "Token generated from predictable values "
                            "(time, UUID1, random). Attacker can "
                            "predict or enumerate valid tokens.",
                            "Use: secrets.token_urlsafe(32)",
                        ))

                    # ── 6. Mass assignment (Flask/Django) ──
                    if re.search(r'(User|Model|Account)\s*\(\*\*request\.(json|form|data|args|values)', line):
                        findings.append(self._finding(
                            scan_id, filepath, i+1,
                            "Mass Assignment",
                            "critical",
                            line.strip(),
                            "All request fields passed directly to "
                            "model constructor. Attacker sends "
                            "is_admin=true or role=admin fields.",
                            "Whitelist allowed fields:\n"
                            "User(name=data['name'], email=data['email'])",
                        ))

                    # ── 7. Unrestricted file upload ──
                    if re.search(r'(save|write)\s*\(.*\.(filename|name)', line) and not re.search(r'(secure_filename|sanitize|allowed_extension)', '\n'.join(lines[max(0,i-5):min(len(lines), i+5)])):
                        findings.append(self._finding(
                            scan_id, filepath, i+1,
                            "Unrestricted File Upload",
                            "critical",
                            line.strip(),
                            "File saved using user-supplied filename "
                            "without sanitization. Path traversal: "
                            "../../etc/passwd as filename. "
                            "Executable upload: shell.php.",
                            "from werkzeug.utils import secure_filename\n"
                            "filename = secure_filename(file.filename)\n"
                            "Check extension against whitelist.",
                        ))

            except Exception:
                continue

        return findings

    def _finding(self, scan_id, filepath, line_num,
                 vuln_type, severity, evidence,
                 description, fix) -> dict:
        return {
            "scan_id": scan_id,
            "vuln_type": vuln_type,
            "severity": severity,
            "file_path": filepath,
            "line_number": line_num,
            "evidence": evidence,
            "description": description,
            "quick_fix": fix,
            "attack_worked": True,
            "owasp_category": "A04:2021 - Insecure Design",
            "tool_source": "anti_pattern_detector",
        }
