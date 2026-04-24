import socket
import requests
import redis
import pymongo
import logging
import uuid
from urllib.parse import urlparse
from typing import List, Dict, Any
import asyncio
from playwright.async_api import async_playwright

logger = logging.getLogger(__name__)

class DatabaseExposureService:
    """
    Database Exposure & Admin Sentinel Engine.
    Detects unauthenticated databases and exposed administrative panels.
    Uses Playwright for advanced browser-based validation.
    """

    ADMIN_PANELS = {
        "/phpmyadmin": "phpMyAdmin database admin",
        "/_ah/admin": "Google App Engine admin",
        "/adminer": "Adminer database tool",
        "/solr/admin": "Apache Solr admin",
        "/kibana": "Kibana (Elasticsearch UI)",
        "/flower": "Celery task monitor",
        "/actuator": "Spring Boot actuator",
        "/actuator/env": "Spring Boot env vars (secrets!)",
        "/actuator/heapdump": "JVM heap dump (passwords in memory!)",
        "/h2-console": "H2 Database console",
        "/jenkins": "Jenkins CI (code execution possible)",
    }

    # Ports that often host admin consoles or UIs
    PORT_PANELS = {
        4848: "GlassFish admin console",
        5601: "Kibana dashboard",
        15672: "RabbitMQ management",
        8161: "ActiveMQ admin",
    }

    def scan(self, target_url: str, scan_id: str, progress_callback=None) -> List[Dict[str, Any]]:
        findings = []
        domain = urlparse(target_url).netloc.split(":")[0]
        if not domain:
            return findings

        # 1. MongoDB - No Auth
        if progress_callback:
            progress_callback("Checking MongoDB exposure...", 5)
        try:
            client = pymongo.MongoClient(
                domain, 27017,
                serverSelectionTimeoutMS=2000,
                connectTimeoutMS=2000
            )
            db_list = client.list_database_names()
            findings.append({
                "scan_id": uuid.UUID(scan_id),
                "vuln_type": "MongoDB No Authentication",
                "severity": "critical",
                "category": "database",
                "evidence": f"Successfully connected to MongoDB without credentials. Databases: {', '.join(db_list[:5])}",
                "description": f"MongoDB is publicly accessible with no password. This allows an attacker to read, modify, or delete all {len(db_list)} databases.",
                "url": f"mongodb://{domain}:27017",
                "attack_worked": True,
                "was_attempted": True,
                "tool_source": "database_guard",
                "owasp_category": "A05:2021 - Security Misconfiguration",
                "attack_name": "Direct MongoDB Data Extraction",
            })
            client.close()
        except Exception:
            pass

        # 2. Redis - No Auth
        if progress_callback:
            progress_callback("Checking Redis exposure...", 15)
        try:
            r = redis.Redis(host=domain, port=6379, socket_connect_timeout=2, socket_timeout=2)
            info = r.info()
            keys_count = r.dbsize()
            findings.append({
                "scan_id": uuid.UUID(scan_id),
                "vuln_type": "Redis No Authentication",
                "severity": "critical",
                "category": "database",
                "evidence": f"Connected to Redis without password. Storage contains {keys_count} keys. OS: {info.get('os')}",
                "description": "Redis is publicly accessible. Attackers can read sensitive cached data (sessions, tokens) or execute system commands via RDB/AOF configuration.",
                "url": f"redis://{domain}:6379",
                "attack_worked": True,
                "was_attempted": True,
                "tool_source": "database_guard",
                "owasp_category": "A05:2021 - Security Misconfiguration",
                "attack_name": "Redis Data Access",
            })
        except Exception:
            pass

        # 3. Elasticsearch - No Auth
        if progress_callback:
            progress_callback("Checking Elasticsearch exposure...", 25)
        try:
            resp = requests.get(f"http://{domain}:9200/_cat/indices?format=json", timeout=3)
            if resp.status_code == 200:
                indices = resp.json()
                findings.append({
                    "scan_id": uuid.UUID(scan_id),
                    "vuln_type": "Elasticsearch Public Access",
                    "severity": "critical",
                    "category": "database",
                    "evidence": f"Elasticsearch open. Found {len(indices)} indices. First index: {indices[0]['index'] if indices else 'None'}",
                    "description": "Elasticsearch allows unauthenticated access. An attacker can perform full-text searches and extract the entire data store.",
                    "url": f"http://{domain}:9200",
                    "attack_worked": True,
                    "was_attempted": True,
                    "tool_source": "database_guard",
                    "owasp_category": "A05:2021 - Security Misconfiguration",
                    "attack_name": "Elasticsearch Cluster Search",
                })
        except Exception:
            pass

        # 4. Admin Panels & Browser Validation (Playwright)
        if progress_callback:
            progress_callback("Probing for exposed admin panels...", 40)
        
        # We'll use a mix of requests for speed and Playwright for high-fidelity verification
        for i, (path, desc) in enumerate(self.ADMIN_PANELS.items()):
            if progress_callback:
                pct = 40 + int((i / len(self.ADMIN_PANELS)) * 40)
                progress_callback(f"Probing {path}...", pct)
            try:
                test_url = f"http://{domain}{path}"
                resp = requests.get(test_url, timeout=3, allow_redirects=True)
                if resp.status_code == 200 and any(keyword in resp.text.lower() for keyword in ["admin", "login", "dashboard", "console"]):
                    # If requests found it, use Playwright to verify if it's truly interactive
                    if self._verify_with_playwright(test_url):
                        findings.append({
                            "scan_id": uuid.UUID(scan_id),
                            "vuln_type": "Exposed Admin Panel",
                            "severity": "critical",
                            "category": "access_control",
                            "evidence": f"Verified {desc} is publicly accessible at {test_url}",
                            "description": f"A sensitive administrative console is exposed without proper network segmentation or authentication. This is a common entry point for targeted attacks.",
                            "url": test_url,
                            "attack_worked": True,
                            "was_attempted": True,
                            "tool_source": "database_guard",
                            "owasp_category": "A01:2021 - Broken Access Control",
                            "attack_name": "Administrative Console Probing",
                        })
            except Exception:
                continue

        # Port-based panels
        for port, desc in self.PORT_PANELS.items():
            try:
                test_url = f"http://{domain}:{port}"
                resp = requests.get(test_url, timeout=2)
                if resp.status_code == 200:
                    findings.append({
                        "scan_id": uuid.uuid4(), # scan_id from params
                        "vuln_type": "Exposed Management UI",
                        "severity": "critical",
                        "category": "access_control",
                        "evidence": f"{desc} found running on port {port}",
                        "description": f"Management UI is exposed on port {port}. This often hosts sensitive cluster or service information.",
                        "url": test_url,
                        "attack_worked": True,
                        "was_attempted": True,
                        "tool_source": "database_guard",
                        "owasp_category": "A05:2021 - Security Misconfiguration",
                        "attack_name": "Management Port Discovery",
                    })
            except Exception:
                pass

        if progress_callback:
            progress_callback("Database and Admin exposure checks complete.", 100)
            
        return findings

    def _verify_with_playwright(self, url: str) -> bool:
        """
        Uses Playwright to confirm the page loads correctly and is an actual panel.
        """
        try:
            return asyncio.run(self._run_playwright_check(url))
        except Exception as e:
            logger.debug(f"Playwright verification failed for {url}: {e}")
            return False

    async def _run_playwright_check(self, url: str) -> bool:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            page = await browser.new_page()
            try:
                response = await page.goto(url, timeout=5000)
                if response and response.status == 200:
                    # Wait for some content to load to avoid false positives from empty pages
                    await page.wait_for_timeout(1000)
                    content = await page.content()
                    # Check for common admin/login identifiers in the rendered HTML
                    keywords = ["admin", "login", "password", "sign in", "dashboard", "console"]
                    if any(k in content.lower() for k in keywords):
                        return True
                return False
            finally:
                await browser.close()
