import time
import statistics
import requests
import uuid
import logging
from typing import List, Dict, Any
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

class BrowserDosService:
    """
    Advanced availability and infrastructure-logic scanner.
    Tests for Rate Limit bypass, User Enumeration timing oracles, and stability under large payloads.
    """

    def scan(self, target_url: str, scan_id: str, intensity: str = "standard", progress_callback=None) -> List[Dict[str, Any]]:
        findings = []
        
        # ── 1. Rate Limit & Refresh DoS ──
        if progress_callback: progress_callback("⚡ Testing infrastructure stability under load...", 78)
        findings.extend(self._test_refresh_dos(target_url, scan_id, intensity))
        
        # ── 2. Username Timing Attack ──
        if progress_callback: progress_callback("🎯 Probing login timing oracles...", 81)
        findings.extend(self._test_login_timing(target_url, scan_id))
        
        # ── 3. Large Payload Stability ──
        if progress_callback: progress_callback("💣 Testing stability with oversized payloads...", 84)
        findings.extend(self._test_large_payload(target_url, scan_id))
        
        return findings

    def _test_refresh_dos(self, target_url: str, scan_id: str, intensity: str) -> List[Dict[str, Any]]:
        findings = []
        request_count = 100 if intensity in ["deep", "aggressive"] else 40
        start_times = []
        status_codes = []
        
        session = requests.Session()
        session.verify = False  # Standard for our internal scanners
        
        for i in range(request_count):
            start = time.time()
            try:
                r = session.get(target_url, timeout=10)
                status_codes.append(r.status_code)
            except Exception:
                status_codes.append(503)
            end = time.time()
            start_times.append(end - start)
            
        if not start_times: return []
        
        avg_overall = statistics.mean(start_times)
        first_5_avg = statistics.mean(start_times[:5])
        last_5_avg = statistics.mean(start_times[-5:])
        
        # Degradation check: if last 5 are 3x slower than first 5
        if last_5_avg > first_5_avg * 3 and last_5_avg > 0.5:
            findings.append({
                "scan_id": uuid.UUID(scan_id),
                "vuln_type": "Infrastructure Degradation / DoS Possible",
                "severity": "high",
                "category": "Infrastructure",
                "url": target_url,
                "evidence": f"Initial response: {first_5_avg:.2f}s. Final response: {last_5_avg:.2f}s. Server speed degraded by {(last_5_avg/first_5_avg):.1f}x under light load.",
                "description": "Server performance significantly degrades when receiving rapid requests. This indicates poor resource management or lack of caching/rate-limiting, allowing an attacker to cause a Denial of Service with minimal resources.",
                "attack_worked": True,
                "was_attempted": True,
                "tool_source": "browser_dos_engine",
                "owasp_category": "A05:2021 - Security Misconfiguration",
                "money_loss_min": 50000,
                "money_loss_max": 2000000,
                "attack_name": "Resource Exhaustion / Slow-DoS",
                "quick_fix": "Implement strict rate limiting and move expensive operations to an asynchronous background queue."
            })

        # Check for absolute lack of rate limiting (429 status)
        rate_limited = sum(1 for s in status_codes if s == 429)
        if rate_limited == 0 and len(status_codes) >= 40:
            findings.append({
                "scan_id": uuid.UUID(scan_id),
                "vuln_type": "Rate Limiting Not Enforced",
                "severity": "medium",
                "category": "Config",
                "url": target_url,
                "evidence": f"Sent {request_count} burst requests. Result: 0 blocks (0% throttling). Server accepted all traffic.",
                "description": "The application does not enforce rate limits on its primary endpoint. This allows for automated scraping, credential stuffing, and brute force attacks.",
                "attack_worked": True,
                "was_attempted": True,
                "tool_source": "browser_dos_engine",
                "owasp_category": "A01:2021 - Broken Access Control",
                "money_loss_min": 10000,
                "money_loss_max": 500000,
                "attack_name": "Rate Limit Bypass",
                "quick_fix": "Deploy a WAF or middleware rate-limiter (e.g. Nginx limit_req or Redis-based throttling)."
            })
            
        return findings

    def _test_login_timing(self, target_url: str, scan_id: str) -> List[Dict[str, Any]]:
        findings = []
        domain = urlparse(target_url).netloc.split(":")[0]
        login_paths = ["/login", "/api/login", "/api/auth/login", "/signin", "/api/v1/auth/login"]
        
        for path in login_paths:
            url = target_url.rstrip("/") + path
            try:
                # 1. Quick probe to see if endpoint exists
                check = requests.options(url, timeout=3)
                if check.status_code == 404: continue
                
                timings_valid = []
                timings_invalid = []
                
                # Sample size: 10 pairs
                for _ in range(10):
                    # Test possible "real" looking email
                    start = time.time()
                    requests.post(url, json={"email": f"admin@{domain}", "password": "wrong_password_12345"}, timeout=5)
                    timings_valid.append(time.time() - start)
                    
                    # Test obviously fake email
                    start = time.time()
                    requests.post(url, json={"email": "non_existent_user_99999@random.com", "password": "wrong_password_12345"}, timeout=5)
                    timings_invalid.append(time.time() - start)
                
                if not timings_valid or not timings_invalid: continue
                
                avg_v = statistics.mean(timings_valid)
                avg_i = statistics.mean(timings_invalid)
                difference = abs(avg_v - avg_i)
                
                # > 75ms difference is a strong indicator of a timing oracle
                if difference > 0.075:
                    findings.append({
                        "scan_id": uuid.UUID(scan_id),
                        "vuln_type": "User Enumeration via Timing Attack",
                        "severity": "medium",
                        "category": "Auth",
                        "url": url,
                        "evidence": f"Timing Oracle detected. Avg exist: {avg_v*1000:.0f}ms. Avg non-exist: {avg_i*1000:.0f}ms. Delta: {difference*1000:.0f}ms.",
                        "description": "The authentication endpoint reveals whether a user account exists by taking different amounts of time to process the request. Attackers can use this to enumerate valid users.",
                        "attack_worked": True,
                        "was_attempted": True,
                        "tool_source": "browser_dos_engine",
                        "owasp_category": "A07:2021 - Identification Failures",
                        "money_loss_min": 25000,
                        "money_loss_max": 1000000,
                        "attack_name": "Authentication Timing Attack",
                        "quick_fix": "Use a constant-time comparison for password checking and always perform the same number of hashing iterations regardless of user existence."
                    })
                    break # Found one login, don't need to spray all
            except Exception:
                continue
                
        return findings

    def _test_large_payload(self, target_url: str, scan_id: str) -> List[Dict[str, Any]]:
        findings = []
        payloads = [
            {"desc": "Large String", "data": "A" * 500000}, # 500KB
            {"desc": "Deep Nesting", "data": {"a": {"b": {"c": {"d": {"e": {"f": {"g": "h"}}}}}}}},
            {"desc": "Mega Array", "data": list(range(5000))}
        ]
        
        for p in payloads:
            try:
                r = requests.post(target_url, json=p["data"], timeout=8)
                if r.status_code >= 500:
                    findings.append({
                        "scan_id": uuid.UUID(scan_id),
                        "vuln_type": "Server Error on Large Payload",
                        "severity": "high",
                        "category": "Infrastructure",
                        "url": target_url,
                        "evidence": f"Sent {p['desc']} to root. Received HTTP {r.status_code}. Possible memory exhaustion or unhandled exception.",
                        "description": "Server crashes or returns 500 Internal Server Error when processing large or complex JSON payloads. This can be abused for Denial of Service.",
                        "attack_worked": True,
                        "was_attempted": True,
                        "tool_source": "browser_dos_engine",
                        "owasp_category": "A05:2021 - Security Misconfiguration",
                        "money_loss_min": 50000,
                        "money_loss_max": 1500000,
                        "attack_name": "JSON Payload DoS",
                        "quick_fix": "Implement maximum payload size limits and use schema validation to restrict depth and complexity."
                    })
                    break
            except (requests.exceptions.ConnectionError, requests.exceptions.Timeout):
                findings.append({
                    "scan_id": uuid.UUID(scan_id),
                    "vuln_type": "Service Timeout on Large Payload",
                    "severity": "high",
                    "category": "Infrastructure",
                    "url": target_url,
                    "evidence": f"Server timed out after receiving {p['desc']}.",
                    "description": "The service hangs or becomes unresponsive when sent a large payload, indicating a lack of input sanitization or resource limits.",
                    "attack_worked": True,
                    "was_attempted": True,
                    "tool_source": "browser_dos_engine",
                    "owasp_category": "A05:2021 - Security Misconfiguration",
                })
                break
            except Exception:
                continue
                
        return findings
