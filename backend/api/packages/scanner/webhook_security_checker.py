import re
from pathlib import Path


class WebhookSecurityChecker:
    """
    Detects insecure webhook/callback handling patterns:
    - missing signature verification
    - missing replay protections
    """

    SCAN_EXTENSIONS = {".py", ".js", ".ts"}
    SKIP_PATH_HINTS = ("node_modules", "__pycache__", "/dist/", "/build/", "/coverage/")

    WEBHOOK_HINT_PATTERN = re.compile(
        r"(webhook|callback|notify|event).*(route|handler|endpoint)|@.*webhook|/webhook|/callback",
        re.IGNORECASE,
    )

    SIGNATURE_HINT_PATTERN = re.compile(
        r"(signature|hmac|sha256|verify|x-hub-signature|stripe-signature|compare_digest)",
        re.IGNORECASE,
    )

    REPLAY_HINT_PATTERN = re.compile(
        r"(timestamp|nonce|replay|idempotency|event_id|event-id)",
        re.IGNORECASE,
    )

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        root = Path(code_path)
        if not root.exists():
            return findings

        for file in root.rglob("*"):
            if not file.is_file() or file.suffix.lower() not in self.SCAN_EXTENSIONS:
                continue
            norm = str(file).replace("\\", "/")
            if any(skip in norm for skip in self.SKIP_PATH_HINTS):
                continue

            try:
                source = file.read_text(errors="replace")
            except Exception:
                continue

            lines = source.splitlines()
            filepath = str(file.relative_to(root))

            for i, line in enumerate(lines):
                if not self.WEBHOOK_HINT_PATTERN.search(line):
                    continue

                context = "\n".join(lines[i : min(i + 35, len(lines))])

                has_sig_check = bool(self.SIGNATURE_HINT_PATTERN.search(context))
                has_replay_check = bool(self.REPLAY_HINT_PATTERN.search(context))

                if not has_sig_check:
                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": "Webhook Without Signature Verification",
                            "severity": "critical",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": line.strip()[:180],
                            "description": (
                                "Webhook/callback endpoint appears to accept requests "
                                "without sender signature verification."
                            ),
                            "quick_fix": (
                                "Verify provider HMAC/signature header and reject invalid events."
                            ),
                            "attack_worked": True,
                            "owasp_category": "A01:2021 - Broken Access Control",
                            "tool_source": "webhook_checker",
                        }
                    )

                if not has_replay_check:
                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": "Webhook Replay Attack Possible",
                            "severity": "high",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": line.strip()[:180],
                            "description": (
                                "Webhook flow lacks replay-resistant checks "
                                "(event ID/idempotency/timestamp/nonce)."
                            ),
                            "quick_fix": (
                                "Store processed event IDs and enforce timestamp freshness windows."
                            ),
                            "attack_worked": True,
                            "owasp_category": "A01:2021 - Broken Access Control",
                            "tool_source": "webhook_checker",
                        }
                    )

        return findings
