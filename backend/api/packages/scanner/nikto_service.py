import subprocess
import json
import logging
from urllib.parse import urlparse

logger = logging.getLogger(__name__)


class NiktoService:

    def scan(
        self,
        target_url: str,
        scan_id: str,
        on_progress,
        discovered_urls: list = None,
    ) -> list:
        on_progress(
            "🔎 Nikto web server audit...",
            82, tool="nikto",
        )
        
        all_findings = []
        # Sample URLs to avoid extremely long scans
        targets = list(set([target_url] + (discovered_urls or [])[:5]))

        for i, target in enumerate(targets):
            output_file = f"/tmp/{scan_id}_nikto_{i}.json"
            
            if len(targets) > 1:
                on_progress(f"🔎 Nikto: Auditing {urlparse(target).path or '/'}...", 82 + int((i/len(targets))*5), tool="nikto")

            cmd = [
                "nikto",
                "-h",             target,
                "-o",             output_file,
                "-Format",        "json",
                "-timeout",       "8",
                "-maxtime",       "60s", # Reduced for multi-target
                "-nointeractive",
                "-C", "all",
            ]

            try:
                subprocess.run(
                    cmd,
                    capture_output=True,
                    text=True,
                    timeout=120,
                )
                all_findings.extend(self._parse(output_file, scan_id))
            except Exception as e:
                logger.debug(f"Nikto target {target} failed: {e}")
                continue

        return all_findings

    def _parse(
        self, output_file: str, scan_id: str
    ) -> list:
        findings = []

        try:
            with open(output_file) as f:
                data = json.load(f)
        except Exception:
            return []

        for item in data.get(
            "vulnerabilities", []
        ):
            msg  = item.get("msg", "")
            uri  = item.get("uri", "")
            osvdb = item.get("OSVDB", "0")

            msg_lower = msg.lower()

            if any(k in msg_lower for k in [
                "default password",
                "backdoor", "rce",
                "command exec",
                "remote code",
            ]):
                severity = "critical"
            elif any(k in msg_lower for k in [
                "outdated", "vulnerable",
                "version", "exposed",
                "allowed", "cve",
            ]):
                severity = "high"
            elif any(k in msg_lower for k in [
                "found", "backup",
                "test", "debug",
                "accessible",
            ]):
                severity = "medium"
            else:
                severity = "low"

            if severity in ["low"] and \
               "osvdb-0" in f"osvdb-{osvdb}".lower():
                continue

            findings.append({
                "scan_id":      scan_id,
                "vuln_type":
                    "Server Misconfiguration",
                "severity":     severity,
                "category":     "config",
                "url":          uri or "",
                "evidence":
                    msg[:300],
                "description":
                    f"Nikto: {msg[:500]} "
                    f"(OSVDB-{osvdb})",
                "attack_worked":
                    severity in [
                        "critical", "high", "medium"
                    ],
                "was_attempted": True,
                "tool_source":   "nikto",
                "owasp_category":
                    "A05:2021 - Security "
                    "Misconfiguration",
                "money_loss_min": 5000,
                "money_loss_max": 500000,
                "attack_name":
                    "Server Misconfiguration",
            })

        return findings
