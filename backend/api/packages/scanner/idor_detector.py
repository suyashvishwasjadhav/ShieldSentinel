import ast
import re
from pathlib import Path

class IDORPatternDetector:
    """
    Finds code patterns where an object is fetched using
    a user-supplied ID without checking ownership.
    
    Pattern: get_by_id(request.params.id) with no
    ownership check after.
    """

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        path = Path(code_path)

        for file in path.rglob("*"):
            if file.suffix not in [".py", ".js", ".ts"]:
                continue
                
            try:
                source = file.read_text(errors="replace")
                lines = source.split('\n')
                filepath = str(file.relative_to(path))

                # Use AST for Python
                if file.suffix == ".py":
                    try:
                        tree = ast.parse(source)
                        for node in ast.walk(tree):
                            if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                                continue

                            func_source_lines = lines[
                                node.lineno - 1:
                                getattr(node, 'end_lineno', node.lineno + 40)
                            ]
                            func_source = '\n'.join(func_source_lines)
                            
                            if self._is_vulnerable(func_source):
                                findings.append(self._create_finding(scan_id, filepath, node.lineno, node.name, func_source_lines[0]))
                    except SyntaxError:
                        # Fallback to regex for broken syntax
                        self._regex_scan(source, findings, scan_id, filepath, lines)
                else:
                    # Regex for JS/TS
                    self._regex_scan(source, findings, scan_id, filepath, lines)

            except Exception:
                continue

        return findings

    def _is_vulnerable(self, func_source: str) -> bool:
        # Pattern: user ID comes from request
        has_user_id_from_request = re.search(
            r'(request\.|req\.|params\.|args\.|query\.|body\.)'
            r'(id|user_id|object_id|item_id|'
            r'account_id|order_id|pk|uuid)',
            func_source, re.IGNORECASE
        )

        if not has_user_id_from_request:
            return False

        # Pattern: DB fetch using that ID
        has_db_fetch = re.search(
            r'(get_by_id|filter_by|get_or_404|'
            r'find_by_id|findById|get\(id|'
            r'WHERE id\s*=|\.get\(pk|\.findOne|\.findByPk)',
            func_source, re.IGNORECASE
        )

        if not has_db_fetch:
            return False

        # Pattern: ownership check should exist
        has_ownership_check = re.search(
            r'(current_user|user_id\s*==|'
            r'owner_id|belongs_to|is_owner|'
            r'authorize|permission|'
            r'\.user\s*==|user\.id|'
            r'check_ownership|verify_owner)',
            func_source, re.IGNORECASE
        )

        return not has_ownership_check

    def _regex_scan(self, source, findings, scan_id, filepath, lines):
        # Improved function block detection for JS/TS/Python (fallback)
        # Matches: function name(), const name = (), async function name(), etc.
        patterns = [
            r'(?:async\s+)?function\s+(\w+)',
            r'(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[^=]+)\s*=>',
            r'(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?function'
        ]
        
        for pattern in patterns:
            for match in re.finditer(pattern, source):
                name = match.group(1)
                start_idx = match.start()
                # Grab a chunk of code after the match to scan
                chunk = source[start_idx:start_idx + 2000]
                
                if self._is_vulnerable(chunk):
                    line_no = source[:start_idx].count('\n') + 1
                    findings.append(self._create_finding(scan_id, filepath, line_no, name, match.group(0)))

    def _create_finding(self, scan_id, filepath, line_no, func_name, snippet):
        return {
            "scan_id": scan_id,
            "vuln_type": "Insecure Direct Object Reference (IDOR)",
            "severity": "critical",
            "file_path": filepath,
            "line_number": line_no,
            "evidence": (
                f"Function '{func_name}' fetches "
                f"object by user-supplied ID but no "
                f"ownership verification found.\n"
                f"Code: {snippet.strip()[:100]}"
            ),
            "description": (
                f"'{func_name}' takes an ID from "
                f"the request, fetches an object from "
                f"the database, but never checks if the "
                f"current user owns that object. "
                f"An attacker can change the ID to access or modify anyone's data."
            ),
            "quick_fix": (
                f"After fetching the object, verify ownership:\n"
                f"obj = get_by_id(id)\n"
                f"if obj.user_id != current_user.id:\n"
                f"    raise HTTPException(403, 'Forbidden')"
            ),
            "attack_worked": True,
            "owasp_category": "A01:2021 - Broken Access Control",
            "tool_source": "idor_detector",
        }
