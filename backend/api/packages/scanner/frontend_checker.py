import re
from pathlib import Path


class FrontendSecurityChecker:
    """
    Scans frontend code for high-impact client-side security issues.
    """

    FRONTEND_EXTENSIONS = {
        ".js",
        ".jsx",
        ".ts",
        ".tsx",
        ".vue",
        ".svelte",
        ".html",
    }

    SKIP_PATH_HINTS = (
        "node_modules",
        "__pycache__",
        "/dist/",
        ".test.",
        ".spec.",
        "/coverage/",
    )

    FRONTEND_RISKS = {
        r"dangerouslySetInnerHTML": (
            "dangerouslySetInnerHTML Usage",
            "high",
            (
                "dangerouslySetInnerHTML bypasses React's default XSS protections. "
                "Untrusted data here can become stored or reflected XSS."
            ),
            "Sanitize with DOMPurify before rendering dynamic HTML.",
            "A03:2021 - Injection",
        ),
        r"innerHTML\s*=(?!=)": (
            "innerHTML Assignment",
            "high",
            (
                "Assigning to innerHTML can execute untrusted markup/scripts and "
                "create XSS sinks."
            ),
            "Prefer textContent or sanitize strictly before assignment.",
            "A03:2021 - Injection",
        ),
        r"document\.write\s*\(": (
            "document.write Usage",
            "high",
            (
                "document.write can execute scripts and unexpectedly overwrite the DOM, "
                "expanding XSS and UX risks."
            ),
            "Use createElement/appendChild and avoid dynamic script injection.",
            "A03:2021 - Injection",
        ),
        r"\beval\s*\(": (
            "eval() Usage",
            "critical",
            (
                "eval executes arbitrary JavaScript. If attacker-controlled input reaches "
                "eval, this can become code execution."
            ),
            "Remove eval and refactor with safe parsers and explicit logic.",
            "A03:2021 - Injection",
        ),
        (
            r"localStorage\.(setItem|getItem)\s*\(\s*['\"][^'\"]*"
            r"(token|auth|jwt|session)[^'\"]*['\"]"
        ): (
            "JWT/Auth Token in localStorage",
            "high",
            (
                "Auth/session tokens in localStorage are readable by JavaScript and "
                "exposed during XSS."
            ),
            "Use HttpOnly secure cookies for sensitive tokens.",
            "A07:2021 - Identification and Authentication Failures",
        ),
        r"window\.postMessage\s*\(": (
            "postMessage Usage",
            "medium",
            (
                "postMessage is cross-origin capable and must enforce strict target origin "
                "and receiver-side origin checks."
            ),
            "Set explicit target origin and verify event.origin before processing.",
            "A05:2021 - Security Misconfiguration",
        ),
        r"\.on\s*\(\s*[\"']message[\"']": (
            "Message Event Listener",
            "medium",
            (
                "Message listeners should validate trusted origins before accepting "
                "received data."
            ),
            "Reject unexpected event.origin values before handling data.",
            "A05:2021 - Security Misconfiguration",
        ),
        (
            r"(http|https)://[a-zA-Z0-9\-\.]+/api[^\n]*"
            r"\+\s*(user|input|param|query)"
        ): (
            "User Input in API URL",
            "high",
            (
                "User-controlled URL concatenation can enable malicious request targeting "
                "and authorization bypass patterns."
            ),
            "Validate route/host/path parts against an allowlist before use.",
            "A01:2021 - Broken Access Control",
        ),
        r"new Function\s*\(": (
            "new Function() Constructor",
            "critical",
            (
                "new Function compiles and executes dynamic code similarly to eval, "
                "increasing injection risk."
            ),
            "Remove dynamic function construction and use explicit code paths.",
            "A03:2021 - Injection",
        ),
        r"\.setAttribute\s*\(\s*[\"']on": (
            "setAttribute with Event Handler",
            "high",
            (
                "Setting event attributes (onclick/onerror) dynamically can create XSS "
                "execution sinks."
            ),
            "Use addEventListener and avoid dynamic event handler strings.",
            "A03:2021 - Injection",
        ),
        r"srcdoc\s*=": (
            "iframe srcdoc Usage",
            "medium",
            (
                "srcdoc injects HTML into iframes directly and can execute untrusted "
                "content if not sanitized."
            ),
            "Sanitize srcdoc content and enforce restrictive sandbox policy.",
            "A03:2021 - Injection",
        ),
        r"location\.href\s*=\s*(req|user|param|input|query)": (
            "Open Redirect via location.href",
            "high",
            (
                "Redirecting via user-controlled values can produce phishing-friendly "
                "open redirect behavior."
            ),
            "Allowlist redirect domains/paths before assigning location.href.",
            "A01:2021 - Broken Access Control",
        ),
    }

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        root = Path(code_path)
        if not root.exists():
            return findings

        for file in root.rglob("*"):
            if not file.is_file() or file.suffix.lower() not in self.FRONTEND_EXTENSIONS:
                continue

            filepath_str = str(file).replace("\\", "/")
            if any(skip in filepath_str for skip in self.SKIP_PATH_HINTS):
                continue

            try:
                source = file.read_text(errors="replace")
            except Exception:
                continue

            lines = source.splitlines()
            rel = str(file.relative_to(root))

            for idx, line in enumerate(lines):
                stripped = line.strip()
                if stripped.startswith(("//", "/*", "*", "<!--")):
                    continue

                for pattern, details in self.FRONTEND_RISKS.items():
                    vuln_type, severity, desc, fix, owasp = details
                    if not re.search(pattern, line, re.IGNORECASE):
                        continue

                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": vuln_type,
                            "severity": severity,
                            "file_path": rel,
                            "line_number": idx + 1,
                            "evidence": stripped[:200],
                            "description": desc,
                            "quick_fix": fix,
                            "attack_worked": True,
                            "owasp_category": owasp,
                            "tool_source": "frontend_checker",
                        }
                    )
                    break

        return findings
