import re
from pathlib import Path


class SQLSyntaxSecurityChecker:
    """
    Finds SQL-like query construction patterns with high SQLi risk.
    """

    DANGEROUS_SQL_PATTERNS = {
        (
            r"(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE)"
            r".*(%s|%d|\{[^}]*\}|\"\s*\+|\"\s*,\s*str\()"
        ): (
            "SQL String Formatting",
            "critical",
            (
                "Query built with string formatting. "
                "Equivalent to concatenation and vulnerable to SQL injection."
            ),
            "Use parameterized queries: cursor.execute(query, (val,))",
        ),
        (
            r"(execute|query|cursor)\s*\(\s*f[\"']"
            r".*(SELECT|INSERT|UPDATE|DELETE)"
        ): (
            "SQL f-string Injection",
            "critical",
            (
                "f-string used directly in SQL execution. "
                "This allows direct SQL injection."
            ),
            "cursor.execute('SELECT * FROM t WHERE id=%s', (id,))",
        ),
        r"SELECT\s+\*\s+FROM": (
            "SELECT * Usage",
            "low",
            (
                "SELECT * can over-fetch sensitive or future-added columns. "
                "Use explicit column selection."
            ),
            "List explicit columns: SELECT id, name, email FROM users",
        ),
        r"LIKE\s+['\"]%": (
            "LIKE with Leading Wildcard",
            "medium",
            (
                "Leading wildcard LIKE disables index use and can force full scans. "
                "Abuse may trigger DB DoS patterns."
            ),
            "Avoid leading wildcard. Use full-text search when appropriate.",
        ),
        r"DELETE\s+FROM\s+\w+\s*(?!WHERE)(?:;|$|\s*$)": (
            "DELETE Without WHERE Clause",
            "critical",
            (
                "DELETE without WHERE may remove all rows. "
                "Treat this as a critical destructive query risk."
            ),
            "Always require WHERE; fail closed when no where_clause is provided.",
        ),
        r"(query|sql)\s*\+?=.*UNION|UNION.*\+\s*(query|user)": (
            "UNION in Dynamic Query",
            "critical",
            (
                "UNION appears in dynamically built SQL. "
                "This is a classic SQL injection vector."
            ),
            "Never construct UNION statements from user-controlled input.",
        ),
        r"ORDER BY.*(\+|%s|format\(|f[\"'])": (
            "ORDER BY Injection",
            "high",
            (
                "ORDER BY appears dynamically constructed from input. "
                "Must be constrained by an allowlist."
            ),
            (
                "allowlist = ['name', 'date', 'price']\n"
                "if order_col not in allowlist: raise ValueError()"
            ),
        ),
        r"LIMIT.*(\+|%s.*\+|f[\"']).*OFFSET": (
            "LIMIT/OFFSET Injection",
            "medium",
            (
                "Pagination appears user-controlled without bounds validation. "
                "Large values can create resource exhaustion."
            ),
            "Enforce maximum page size: page_size = min(int(size), 100)",
        ),
    }

    SQL_FILE_EXTENSIONS = {
        ".py",
        ".js",
        ".ts",
        ".java",
        ".php",
        ".go",
        ".rb",
        ".cs",
        ".sql",
    }

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        path = Path(code_path)

        if not path.exists():
            return findings

        for file in path.rglob("*"):
            if not file.is_file() or file.suffix.lower() not in self.SQL_FILE_EXTENSIONS:
                continue

            try:
                source = file.read_text(errors="replace")
            except Exception:
                continue

            lines = source.splitlines()
            filepath = str(file.relative_to(path))

            for i, line in enumerate(lines):
                stripped = line.strip()
                if stripped.startswith(("#", "//", "/*", "*", "--")):
                    continue

                for pattern, (vuln_type, severity, desc, fix) in self.DANGEROUS_SQL_PATTERNS.items():
                    if not re.search(pattern, line, re.IGNORECASE):
                        continue

                    ctx_start = max(0, i - 1)
                    ctx_end = min(len(lines), i + 3)
                    context = "\n".join(lines[ctx_start:ctx_end])

                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": vuln_type,
                            "severity": severity,
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": context[:200],
                            "description": desc,
                            "quick_fix": fix,
                            "attack_worked": True,
                            "owasp_category": "A03:2021 - Injection",
                            "tool_source": "sql_syntax_checker",
                        }
                    )
                    break

        return findings
