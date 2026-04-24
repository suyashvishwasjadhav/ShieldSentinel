import ast
import re
import logging
from pathlib import Path
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

class AuthLogicChecker:
    """
    Custom SAST engine that analyzes code logic to find missing Authentication 
    and Authorization checks in sensitive functions and API routes.
    """

    # Patterns indicating an auth check is being performed
    AUTH_CHECK_PATTERNS = [
        r'is_authenticated', r'login_required',
        r'require_auth', r'check_permission',
        r'@login_required', r'@auth', r'verify_token',
        r'current_user', r'get_current_user',
        r'request\.user', r'session\[.user',
        r'jwt\.decode', r'token_required',
        r'permission_required', r'has_permission',
        r'authorize', r'is_admin',
        r'user_id\s*==\s*current_user',
        r'owner_id\s*==\s*user',
    ]

    # Sensitive keywords in function names
    SENSITIVE_FUNCTION_NAMES = [
        'delete', 'remove', 'update', 'edit', 'modify',
        'admin', 'transfer', 'payment', 'charge', 'refund',
        'reset_password', 'change_password', 'promote',
        'grant', 'revoke', 'approve', 'create_user',
        'deactivate', 'ban', 'export', 'download',
        'secret', 'private', 'config', 'settings',
    ]

    def scan(self, code_path: str, scan_id: str, on_progress) -> List[Dict[str, Any]]:
        on_progress("🧠 Analyzing Authentication & Authorization logic...", 85, tool="auth_checker")
        
        findings = []
        path = Path(code_path)

        # 1. Python Analysis (AST-based)
        for file in path.rglob("*.py"):
            try:
                # Skip common library dirs if they somehow got in
                if any(p in file.parts for p in ["venv", ".venv", "site-packages"]):
                    continue
                    
                source = file.read_text(errors="replace")
                tree = ast.parse(source)
                findings += self._check_python_file(
                    tree, source, str(file.relative_to(path)),
                    scan_id
                )
            except SyntaxError:
                continue
            except Exception as e:
                logger.debug(f"Error parsing {file}: {e}")

        # 2. JS/TS Analysis (Regex-based for API routes)
        for ext in ["*.js", "*.ts", "*.jsx", "*.tsx"]:
            for file in path.rglob(ext):
                try:
                    if "node_modules" in file.parts:
                        continue
                    source = file.read_text(errors="replace")
                    findings += self._check_js_auth(
                        source,
                        str(file.relative_to(path)),
                        scan_id
                    )
                except Exception as e:
                    logger.debug(f"Error parsing {file}: {e}")

        return findings

    def _check_python_file(self, tree, source, filepath, scan_id) -> List[Dict[str, Any]]:
        findings = []
        lines = source.split('\n')

        for node in ast.walk(tree):
            if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                continue

            func_name = node.name.lower()
            matching_keyword = next((s for s in self.SENSITIVE_FUNCTION_NAMES if s in func_name), None)

            if not matching_keyword:
                continue

            # Extract the function body to look for auth patterns
            start_line = node.lineno - 1
            # We look ahead about 30 lines or until the end of the file
            end_line = getattr(node, 'end_lineno', start_line + 30)
            func_body = '\n'.join(lines[start_line:min(end_line, len(lines))])

            # Check for any auth-related patterns in the code
            has_auth = any(
                re.search(p, func_body, re.IGNORECASE)
                for p in self.AUTH_CHECK_PATTERNS
            )

            if not has_auth:
                findings.append({
                    "scan_id": scan_id,
                    "vuln_type": "Missing Authorization Check",
                    "severity": "high",
                    "category": "sast",
                    "file_path": filepath,
                    "line_number": node.lineno,
                    "evidence": f"Function '{node.name}' (sensitive: {matching_keyword}) lacks auth check.",
                    "description": (
                        f"The function '{node.name}' appears to perform a sensitive operation "
                        f"(keyword: '{matching_keyword}') but no authentication or authorization "
                        f"check was detected in its implementation. This could allow unauthorized "
                        f"users to perform restricted actions."
                    ),
                    "attack_worked": True,
                    "was_attempted": True,
                    "tool_source": "auth_logic_checker",
                    "owasp_category": "A01:2021 - Broken Access Control",
                    "money_loss_min": 10000,
                    "money_loss_max": 1000000,
                    "attack_name": "Broken Access Control (Function Level)",
                    "quick_fix": f"Implement an authorization check (e.g., using a decorator or internal 'if' check) at the start of '{node.name}'."
                })

        return findings

    def _check_js_auth(self, source, filepath, scan_id) -> List[Dict[str, Any]]:
        findings = []
        lines = source.split('\n')

        # Detect common API route definitions (Express, Fastify, Next.js, etc.)
        route_pattern = re.compile(
            r'(router|app|route)\.(get|post|put|delete|patch)'
            r'\s*\(\s*[\'"]([^\'"]+)[\'"]',
            re.IGNORECASE
        )

        for i, line in enumerate(lines):
            match = route_pattern.search(line)
            if not match:
                continue

            method = match.group(2).upper()
            route = match.group(3)

            # Look for auth patterns in the handler context (next 15 lines)
            context = '\n'.join(lines[i:min(i + 15, len(lines))])

            sensitive_route_keywords = ['admin', 'delete', 'update', 'payment', 'transfer', 'user', 'account', 'password', 'reset', 'private']
            matching_keyword = next((s for s in sensitive_route_keywords if s in route.lower()), None)

            if not matching_keyword:
                continue

            # Common JS auth patterns
            js_auth_patterns = ['authenticate', 'authorize', 'isAuth', 'requireAuth', 'verifyToken', 'middleware', 'passport', 'jwt', 'session', 'auth(']
            has_auth = any(p in context for p in js_auth_patterns)

            # Focus primarily on mutating methods which are more dangerous without auth
            if not has_auth and method in ['POST', 'PUT', 'DELETE', 'PATCH']:
                findings.append({
                    "scan_id": scan_id,
                    "vuln_type": "Unprotected API Route",
                    "severity": "high",
                    "category": "sast",
                    "file_path": filepath,
                    "line_number": i + 1,
                    "evidence": f"{method} {route} — missing auth middleware",
                    "description": (
                        f"The API route {method} '{route}' appears to handle a sensitive resource "
                        f"(keyword: '{matching_keyword}') but no authentication middleware was detected. "
                        f"Sensitive mutating operations should always be protected by an authentication layer."
                    ),
                    "attack_worked": True,
                    "was_attempted": True,
                    "tool_source": "auth_logic_checker",
                    "owasp_category": "A01:2021 - Broken Access Control",
                    "money_loss_min": 5000,
                    "money_loss_max": 500000,
                    "attack_name": "Insecure API Exposure",
                    "quick_fix": f"Add an authentication middleware (e.g., 'verifyToken') to the {method} '{route}' route definition."
                })

        return findings
