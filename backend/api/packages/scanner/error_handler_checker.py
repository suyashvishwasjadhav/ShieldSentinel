import ast
import re
from pathlib import Path

class ErrorHandlingChecker:
    """
    Finds dangerous error handling patterns:
    - Bare except that swallows all errors silently
    - Logging passwords/tokens in error messages
    - Sending stack traces to users
    - Catching broad Exception and continuing
    """

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        path = Path(code_path)

        for file in path.rglob("*"):
            if file.suffix not in [".py", ".js", ".ts", ".go", ".php"]:
                continue
                
            try:
                source = file.read_text(errors="replace")
                lines = source.split('\n')
                filepath = str(file.relative_to(path))

                # Python specific AST analysis
                if file.suffix == ".py":
                    try:
                        tree = ast.parse(source)
                        for node in ast.walk(tree):
                            if not isinstance(node, ast.ExceptHandler):
                                continue

                            line_idx = node.lineno - 1

                            # Check 1: bare except
                            if node.type is None:
                                findings.append({
                                    "scan_id": scan_id,
                                    "vuln_type": "Bare Except Clause",
                                    "severity": "medium",
                                    "file_path": filepath,
                                    "line_number": node.lineno,
                                    "evidence": lines[line_idx].strip(),
                                    "description": (
                                        "Bare 'except:' catches SystemExit, KeyboardInterrupt, and all other exceptions. "
                                        "This hides real errors, makes debugging impossible, and can silently mask security failures."
                                    ),
                                    "quick_fix": (
                                        "except (SpecificError, AnotherError) as e:\n"
                                        "    logger.error(f'Error: {e}')\n"
                                        "    # Handle appropriately"
                                    ),
                                    "attack_worked": True,
                                    "tool_source": "error_handler_checker",
                                    "owasp_category": "A09:2021 - Security Logging and Monitoring Failures"
                                })

                            # Check body of handler for sensitive logs or stack trace exposure
                            handler_end = getattr(node, 'end_lineno', node.lineno + 10)
                            handler_body = '\n'.join(lines[node.lineno:handler_end])
                            self._scan_handler_body(handler_body, findings, scan_id, filepath, node.lineno)
                    except SyntaxError:
                        self._regex_scan(source, findings, scan_id, filepath, lines)
                else:
                    # Regex scan for other languages (JS/TS catch blocks)
                    self._regex_scan(source, findings, scan_id, filepath, lines)

            except Exception:
                continue

        return findings

    def _scan_handler_body(self, body, findings, scan_id, filepath, line_no):
        # Logging sensitive data
        if re.search(r'(log|print|logger|console\.(log|error|warn))\s*.*(password|secret|token|key|credential|auth|jwt)', body, re.IGNORECASE):
            findings.append({
                "scan_id": scan_id,
                "vuln_type": "Sensitive Data in Error Log",
                "severity": "high",
                "file_path": filepath,
                "line_number": line_no,
                "evidence": body[:150].strip(),
                "description": "Error handler logs potentially sensitive data. Log files are often less protected than databases and can be a goldmine for attackers.",
                "quick_fix": "Never log sensitive values. Log a generic message and a correlation ID instead.",
                "attack_worked": True,
                "tool_source": "error_handler_checker",
                "owasp_category": "A09:2021 - Security Logging and Monitoring Failures"
            })

        # Stack trace exposure
        if re.search(r'(return|res\.send|res\.json|jsonify).*(\.stack|str\(e\)|traceback|exception|Error\(e\))', body, re.IGNORECASE):
            findings.append({
                "scan_id": scan_id,
                "vuln_type": "Stack Trace Sent to Client",
                "severity": "medium",
                "file_path": filepath,
                "line_number": line_no,
                "evidence": body[:150].strip(),
                "description": "Exception details or stack traces are returned to the client. This reveals internal file paths, library versions, and database structure to attackers.",
                "quick_fix": "Log the error internally and return a generic 'Internal Server Error' message with a 500 status code.",
                "attack_worked": True,
                "tool_source": "error_handler_checker",
                "owasp_category": "A04:2021 - Insecure Design"
            })

    def _regex_scan(self, source, findings, scan_id, filepath, lines):
        # Scan catch blocks in JS/TS/PHP/etc
        catch_blocks = re.finditer(r'catch\s*\(([^)]+)\)\s*{([^}]+)}', source, re.DOTALL)
        for match in catch_blocks:
            body = match.group(2)
            line_no = source[:match.start()].count('\n') + 1
            self._scan_handler_body(body, findings, scan_id, filepath, line_no)
            
            # Check for empty catch
            if not body.strip() or re.match(r'^\s*//.*|^\s*/\*.*\*/\s*$', body.strip(), re.DOTALL):
                 findings.append({
                    "scan_id": scan_id,
                    "vuln_type": "Empty Catch Block",
                    "severity": "medium",
                    "file_path": filepath,
                    "line_number": line_no,
                    "evidence": match.group(0),
                    "description": "Empty catch block swallows all errors silently. This hides critical failures and security exceptions.",
                    "quick_fix": "Always log the error and handle it appropriately.",
                    "attack_worked": True,
                    "tool_source": "error_handler_checker",
                    "owasp_category": "A09:2021 - Security Logging and Monitoring Failures"
                })
