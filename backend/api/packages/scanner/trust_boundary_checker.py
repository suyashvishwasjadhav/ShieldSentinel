import re
from pathlib import Path


class TrustBoundaryChecker:
    """
    Detects backend trust-boundary violations where sensitive values are
    accepted from client-controlled input.
    """

    SCAN_EXTENSIONS = {".py", ".js", ".ts", ".php", ".java", ".rb"}
    SKIP_PATH_HINTS = ("node_modules", "__pycache__", "/dist/", "/build/", "/coverage/")

    TRUST_PATTERNS = [
        {
            "pattern": (
                r"request\.(json|form|args)\s*"
                r"[\.\[]\s*[\"']"
                r"(role|is_admin|admin|permission|user_type|access_level|privilege)"
            ),
            "name": "Role/Permission from Request Body",
            "severity": "critical",
            "description": (
                "Role/permission appears sourced from client input. "
                "Attackers can escalate privileges by tampering request fields."
            ),
            "fix": (
                "Read roles from verified server identity only "
                "(session/JWT + DB-backed user state)."
            ),
        },
        {
            "pattern": (
                r"request\.(json|form|args)\s*"
                r"[\.\[]\s*[\"']"
                r"(price|amount|total|cost|fee|charge)"
            ),
            "name": "Price/Amount from Request Body",
            "severity": "critical",
            "description": (
                "Financial values appear sourced from client input. "
                "Clients can manipulate total/price/amount."
            ),
            "fix": "Compute all financial values on server from trusted catalog data.",
        },
        {
            "pattern": (
                r"request\.(json|form|args|headers)\s*"
                r"[\.\[]\s*[\"']user_id[\"']"
            ),
            "name": "User ID from Request (Not Session)",
            "severity": "critical",
            "description": (
                "User identity appears sourced from client request. "
                "This can allow impersonation and IDOR-style abuse."
            ),
            "fix": "Use authenticated principal identity (e.g., current_user.id) only.",
        },
        {
            "pattern": (
                r"request\.headers\.get\s*\(\s*[\"']"
                r"(X-User-Id|X-Admin|X-Role|X-Permission|X-Auth-User|X-Real-User)"
            ),
            "name": "Trusting User-Controlled Headers",
            "severity": "critical",
            "description": (
                "Auth/identity appears derived from custom headers that clients can forge "
                "if direct backend access is possible."
            ),
            "fix": (
                "Do not trust client headers for identity unless injected by trusted "
                "gateway and cryptographically/verifiably enforced."
            ),
        },
        {
            "pattern": (
                r"(discount|coupon_value|tax_rate|shipping_cost)\s*=\s*"
                r"(request\.|req\.|ctx\.request)"
            ),
            "name": "Financial Values from Client",
            "severity": "critical",
            "description": (
                "Business-critical financial values appear sourced from request payloads. "
                "This may enable free-checkout or billing abuse."
            ),
            "fix": "Derive discounts/tax/shipping from server-side rules only.",
        },
    ]

    TRUSTED_CONTEXT_HINTS = (
        "current_user",
        "session.user",
        "auth.user",
        "jwt.verify",
        "verify_token",
    )

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        root = Path(code_path)
        if not root.exists():
            return findings

        for file in root.rglob("*"):
            if not file.is_file() or file.suffix.lower() not in self.SCAN_EXTENSIONS:
                continue

            normalized_path = str(file).replace("\\", "/")
            if any(skip in normalized_path for skip in self.SKIP_PATH_HINTS):
                continue

            try:
                source = file.read_text(errors="replace")
            except Exception:
                continue

            lines = source.splitlines()
            filepath = str(file.relative_to(root))

            for i, line in enumerate(lines):
                stripped = line.strip()
                if stripped.startswith(("#", "//", "/*", "*", "--")):
                    continue

                window = "\n".join(lines[max(0, i - 2) : min(len(lines), i + 3)])

                for tp in self.TRUST_PATTERNS:
                    if not re.search(tp["pattern"], line, re.IGNORECASE):
                        continue

                    # Reduce obvious false positives where verified identity context is present.
                    if (
                        tp["name"] == "User ID from Request (Not Session)"
                        and any(hint in window for hint in self.TRUSTED_CONTEXT_HINTS)
                    ):
                        continue

                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": tp["name"],
                            "severity": tp["severity"],
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": stripped[:200],
                            "description": tp["description"],
                            "quick_fix": tp["fix"],
                            "attack_worked": True,
                            "owasp_category": "A01:2021 - Broken Access Control",
                            "tool_source": "trust_boundary_checker",
                        }
                    )
                    break

        return findings
