import re
from pathlib import Path


class APIEndpointSecurityAuditor:
    """
    Audits API endpoint definitions for common security gaps.
    """

    ROUTE_PATTERNS_PY = [
        re.compile(
            r"@(app|blueprint|router)\.(route|get|post|put|delete|patch)\s*\(\s*[\"']([^\"']+)[\"']",
            re.IGNORECASE,
        ),
        re.compile(
            r"@(router|app)\.(get|post|put|delete|patch)\s*\(\s*[\"']([^\"']+)[\"']",
            re.IGNORECASE,
        ),
        re.compile(
            r"path\s*\(\s*[\"']([^\"']+)[\"']\s*,\s*(\w+)",
            re.IGNORECASE,
        ),
    ]

    ROUTE_PATTERN_JS = re.compile(
        r"(router|app)\.(get|post|put|delete|patch|all)\s*\(\s*[\"`]([^\"'`]+)[\"`]",
        re.IGNORECASE,
    )

    SENSITIVE_URL_PATTERNS = [
        (re.compile(r"/password", re.IGNORECASE), "Password in URL path"),
        (re.compile(r"/token", re.IGNORECASE), "Token in URL path"),
        (re.compile(r"/secret", re.IGNORECASE), "Secret in URL path"),
        (re.compile(r"/key/", re.IGNORECASE), "Key in URL path"),
        (re.compile(r"/ssn|/social.security", re.IGNORECASE), "SSN in URL path"),
        (
            re.compile(r"/credit.card|/card.number", re.IGNORECASE),
            "Credit card in URL path",
        ),
    ]

    INTERNAL_PATH_PREFIXES = (
        "/debug",
        "/internal",
        "/admin/debug",
        "/dev/",
        "/test/",
        "/health/detailed",
        "/metrics",
        "/actuator",
        "/_debug",
        "/profiler",
        "/stats/internal",
    )

    RATE_LIMIT_HINTS = (
        "rate_limit",
        "ratelimit",
        "throttle",
        "limiter",
        "Throttle",
        "RateLimit",
        "@limit",
        "slowapi",
    )

    AUTH_CHECK_HINTS = (
        "require_auth",
        "login_required",
        "admin_required",
        "is_staff",
        "current_user",
        "authenticate",
    )

    VALIDATION_HINTS = (
        "validate",
        "schema",
        "joi.",
        "yup.",
        "zod.",
        "celebrate",
        "express-validator",
        "body(",
        "param(",
        "query(",
    )

    AUTH_ROUTE_HINTS = (
        "login",
        "auth",
        "token",
        "password",
        "register",
        "signup",
        "forgot",
        "reset",
    )

    SCAN_EXTENSIONS = {".py", ".js", ".ts"}

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        path = Path(code_path)
        if not path.exists():
            return findings

        for file in path.rglob("*"):
            if not file.is_file() or file.suffix.lower() not in self.SCAN_EXTENSIONS:
                continue
            try:
                source = file.read_text(errors="replace")
                filepath = str(file.relative_to(path))
                if file.suffix.lower() == ".py":
                    findings.extend(self._scan_python_routes(source, filepath, scan_id))
                else:
                    findings.extend(self._scan_js_routes(source, filepath, scan_id))
            except Exception:
                continue

        return findings

    def _scan_python_routes(self, source: str, filepath: str, scan_id: str) -> list:
        findings = []
        lines = source.splitlines()

        for i, line in enumerate(lines):
            route_path = None
            method = "GET"

            for route_pattern in self.ROUTE_PATTERNS_PY:
                match = route_pattern.search(line)
                if not match:
                    continue

                if "path" in route_pattern.pattern:
                    route_path = match.group(1)
                    method = "GET"
                else:
                    route_path = match.group(3)
                    method = match.group(2).upper()
                break

            if not route_path:
                continue

            context = "\n".join(lines[i : min(i + 20, len(lines))])

            # 1) Sensitive data in URL.
            for url_re, issue in self.SENSITIVE_URL_PATTERNS:
                if url_re.search(route_path):
                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": "Sensitive Data in URL",
                            "severity": "high",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": f"Route: {method} {route_path}",
                            "description": (
                                f"{issue}. URLs propagate through logs, history, and "
                                "referrers, increasing exposure."
                            ),
                            "quick_fix": "Move sensitive values into request body.",
                            "attack_worked": True,
                            "owasp_category": "A01:2021 - Broken Access Control",
                            "tool_source": "endpoint_auditor",
                        }
                    )

            # 2) Destructive hints in GET handlers.
            if method == "GET" and any(
                word in context.lower()
                for word in ("delete", "remove", "drop", "destroy", "clear")
            ):
                findings.append(
                    {
                        "scan_id": scan_id,
                        "vuln_type": "Destructive Action via GET",
                        "severity": "high",
                        "file_path": filepath,
                        "line_number": i + 1,
                        "evidence": f"GET {route_path} contains destructive logic hints",
                        "description": (
                            "GET route appears to perform destructive actions. "
                            "GET is cacheable/prefetchable and unsafe for state changes."
                        ),
                        "quick_fix": "Use DELETE/POST and enforce CSRF protection.",
                        "attack_worked": True,
                        "owasp_category": "A01:2021 - Broken Access Control",
                        "tool_source": "endpoint_auditor",
                    }
                )

            # 3) Missing rate-limit hints on auth endpoints.
            if any(word in route_path.lower() for word in self.AUTH_ROUTE_HINTS):
                has_rate_limit = any(hint in context for hint in self.RATE_LIMIT_HINTS)
                if not has_rate_limit:
                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": "Missing Rate Limit on Auth Endpoint",
                            "severity": "high",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": f"Auth endpoint {route_path} has no rate-limit hints",
                            "description": (
                                "Authentication route does not appear rate-limited. "
                                "This can enable brute-force attempts."
                            ),
                            "quick_fix": (
                                "Apply throttling middleware/decorators, "
                                "e.g. @limiter.limit('5/minute')."
                            ),
                            "attack_worked": True,
                            "owasp_category": "A07:2021 - Identification and Authentication Failures",
                            "tool_source": "endpoint_auditor",
                        }
                    )

            # 4) Internal/debug endpoint exposure.
            if route_path.startswith(self.INTERNAL_PATH_PREFIXES):
                has_auth_check = any(hint in context for hint in self.AUTH_CHECK_HINTS)
                if not has_auth_check:
                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": "Unprotected Internal Endpoint",
                            "severity": "critical",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": f"Internal endpoint {route_path} has no auth check hints",
                            "description": (
                                "Internal/debug route appears publicly reachable without "
                                "authorization checks."
                            ),
                            "quick_fix": (
                                "Restrict route to trusted network and add role-based "
                                "authorization checks."
                            ),
                            "attack_worked": True,
                            "owasp_category": "A01:2021 - Broken Access Control",
                            "tool_source": "endpoint_auditor",
                        }
                    )

        return findings

    def _scan_js_routes(self, source: str, filepath: str, scan_id: str) -> list:
        findings = []
        lines = source.splitlines()

        for i, line in enumerate(lines):
            match = self.ROUTE_PATTERN_JS.search(line)
            if not match:
                continue

            method = match.group(2).upper()
            route = match.group(3)
            context = "\n".join(lines[i : min(i + 15, len(lines))])

            if method in {"POST", "PUT", "PATCH"}:
                has_validation = any(hint in context for hint in self.VALIDATION_HINTS)
                if not has_validation:
                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": "No Input Validation on API Route",
                            "severity": "medium",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": f"{method} {route}",
                            "description": (
                                f"Route {method} '{route}' appears to accept data without "
                                "validation middleware."
                            ),
                            "quick_fix": (
                                "Add schema-based validation middleware "
                                "(Joi/Zod/express-validator)."
                            ),
                            "attack_worked": True,
                            "owasp_category": "A03:2021 - Injection",
                            "tool_source": "endpoint_auditor",
                        }
                    )

        return findings
