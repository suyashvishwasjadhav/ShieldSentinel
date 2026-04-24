import logging
import uuid
import asyncio
import re
from typing import List, Dict, Any
from urllib.parse import urlparse
from playwright.async_api import async_playwright

logger = logging.getLogger(__name__)

class ConsoleHarvesterService:
    """
    Console Error Harvester.
    Forensic engine that identifies sensitive data leaked in browser logs and network failures.
    """

    SECRET_PATTERNS = {
        r"api[_-]?key[\s:=]+['\"]?([a-z0-9_\-]{20,})": "API Key in Console",
        r"password[\s:=]+['\"]?([^\s'\"]{6,})": "Password in Console",
        r"token[\s:=]+['\"]?([a-z0-9_\-]{20,})": "Token in Console",
        r"secret[\s:=]+['\"]?([^\s'\"]{6,})": "Secret in Console",
        r"(https?://[a-z0-9\-]+\.[a-z]+/[^\s]+)": "Internal URL Leaked",
        r"stack trace": "Stack Trace Exposed",
        r"at [A-Za-z]+\.js:\d+:\d+": "JS Stack Trace",
        r"Error: (.+)": "Application Error",
        r"TypeError: (.+)": "Type Error",
        r"SyntaxError: (.+)": "Syntax Error",
    }

    def scan(self, target_url: str, scan_id: str, progress_callback=None) -> List[Dict[str, Any]]:
        try:
            return asyncio.run(self._run_scan_async(target_url, scan_id, progress_callback))
        except Exception as e:
            logger.error(f"Console Harvester failure: {e}")
            return []

    async def _run_scan_async(self, target_url: str, scan_id: str, progress_callback) -> List[Dict[str, Any]]:
        findings = []
        all_logs = []
        network_failures = []
        
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            context = await browser.new_context()
            page = await context.new_page()

            # Capture console output
            page.on("console", lambda msg: all_logs.append({
                "type": msg.type,
                "text": msg.text,
            }))

            # Capture network failures
            page.on("requestfailed", lambda req: network_failures.append({
                "url": req.url,
                "failure": req.failure,
            }))

            try:
                if progress_callback: progress_callback("Harvester landing on target...", 5)
                await page.goto(target_url, timeout=30000)
                await page.wait_for_timeout(2000)

                # Scroll to trigger lazy loading
                if progress_callback: progress_callback("Triggering lazy-loaded components...", 15)
                for i in range(3):
                    await page.keyboard.press("End")
                    await page.wait_for_timeout(500)

                # Collect links for interior navigation
                links = await page.eval_on_selector_all(
                    "a[href]",
                    "els => els.map(e => e.href).filter(h => h.startsWith(window.location.origin)).slice(0, 10)"
                )

                for i, link in enumerate(links):
                    if progress_callback: progress_callback(f"Auditing forensic state: {urlparse(link).path or '/'}", 20 + int((i/len(links))*60))
                    try:
                        await page.goto(link, timeout=10000)
                        await page.wait_for_timeout(1000)
                    except:
                        continue

            except Exception as e:
                logger.warning(f"Harvester navigation error: {e}")
            finally:
                await browser.close()

        # Processing forensic data
        if progress_callback: progress_callback("Analyzing harvested logs...", 90)
        
        # 1. Analyze Console Logs
        seen_findings = set()
        for log in all_logs:
            for pattern, vuln_type in self.SECRET_PATTERNS.items():
                match = re.search(pattern, log["text"], re.IGNORECASE)
                if match:
                    finding_key = f"{vuln_type}:{match.group(0)[:50]}"
                    if finding_key in seen_findings: continue
                    seen_findings.add(finding_key)
                    
                    findings.append({
                        "scan_id": uuid.UUID(scan_id),
                        "vuln_type": vuln_type,
                        "severity": "high" if any(x in vuln_type for x in ["Key", "Password", "Token", "Secret"]) else "medium",
                        "category": "leak",
                        "evidence": f"Found in browser {log['type']} log: {log['text'][:300]}",
                        "description": f"Sensitive data ({vuln_type}) was found exposed in the browser's console logs. This information is accessible to any user who opens Developer Tools (F12).",
                        "url": target_url,
                        "attack_worked": True,
                        "was_attempted": True,
                        "tool_source": "console_harvester",
                        "owasp_category": "A04:2021 - Insecure Design",
                        "attack_name": "Browser Log Forensic Harvest",
                    })
                    break

        # 2. Analyze Network Failures
        for failure in network_failures:
            if any(p in failure["url"].lower() for p in ["internal", "admin", "api", "config", "secret", ".env"]):
                findings.append({
                    "scan_id": uuid.UUID(scan_id),
                    "vuln_type": "Internal Path exposed via Network Failure",
                    "severity": "medium",
                    "category": "leak",
                    "evidence": f"Failed request to {failure['url']} leaked internal structure. Error: {failure['failure']}",
                    "description": "The application attempted to load a resource from an internal or sensitive path. Even if the request failed, the path itself is now exposed to the client.",
                    "url": failure["url"],
                    "attack_worked": True,
                    "was_attempted": True,
                    "tool_source": "console_harvester",
                    "owasp_category": "A01:2021 - Broken Access Control",
                    "attack_name": "Failed Request Reconnaissance",
                })

        if progress_callback: progress_callback("Harvester mission complete.", 100)
        return findings
