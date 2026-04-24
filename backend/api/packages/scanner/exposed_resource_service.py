import logging
import uuid
import requests
import re
from typing import List, Dict, Any
from urllib.parse import urlparse, urljoin

logger = logging.getLogger(__name__)

class ExposedResourceService:
    """
    Exposed Resource Scanner.
    Rapidly probes for high-value exposed files (.env, .git, backups) via direct HTTP requests.
    Validates content and automatically redacts secrets before storing findings.
    """

    EXPOSED_FILES = {
        # Source code
        "/.git/HEAD": ("Git Repository Exposed", "critical", "Entire source code downloadable"),
        "/.git/config": ("Git Config Exposed", "critical", "Remote URLs and credentials"),
        "/.svn/entries": ("SVN Repository Exposed", "high", "Source control history exposed"),

        # Environment and config
        "/.env": ("Environment File Exposed", "critical", "API keys, DB passwords, all secrets"),
        "/.env.production": ("Production Env Exposed", "critical", "Production secrets exposed"),
        "/.env.local": ("Local Env Exposed", "high", "Dev secrets"),
        "/config.php": ("Config File Exposed", "critical", "Database credentials"),
        "/wp-config.php": ("WordPress Config Exposed", "critical", "DB credentials and secret keys"),
        "/config/database.yml": ("Rails DB Config", "critical", "Database credentials"),
        "/application.yml": ("App Config Exposed", "high", "Application secrets"),
        "/settings.py": ("Django Settings Exposed", "critical", "SECRET_KEY and database passwords"),
        "/config.json": ("Config JSON Exposed", "high", "Application configuration"),
        "/.aws/credentials": ("AWS Credentials Exposed", "critical", "AWS access keys"),

        # Backup files
        "/backup.sql": ("SQL Backup Exposed", "critical", "Full database dump"),
        "/backup.zip": ("Backup Archive Exposed", "critical", "Full application backup"),
        "/database.sql": ("Database Dump Exposed", "critical", "Complete database"),
        "/dump.sql": ("SQL Dump Exposed", "critical", "Database dump"),
        "/db.sqlite3": ("SQLite Database Exposed", "critical", "Entire database file downloadable"),
        "/data.sqlite": ("SQLite Exposed", "critical", "Database file"),

        # Log files
        "/logs/error.log": ("Error Log Exposed", "high", "Stack traces and internal paths"),
        "/var/log/nginx/error.log": ("Nginx Log Exposed", "high", "Server errors and paths"),
        "/storage/logs/laravel.log": ("Laravel Log Exposed", "high", "App errors and exceptions"),
        "/debug.log": ("Debug Log Exposed", "medium", "Debug information"),

        # CI/CD and infrastructure
        "/.travis.yml": ("Travis CI Config", "medium", "Build secrets possibly exposed"),
        "/.circleci/config.yml": ("CircleCI Config", "medium", "Build configuration"),
        "/Dockerfile": ("Dockerfile Exposed", "medium", "Infrastructure details"),
        "/docker-compose.yml": ("Docker Compose Exposed", "high", "Service config and passwords"),
        "/.github/workflows/deploy.yml": ("Deploy Workflow", "medium", "Deployment secrets"),

        # Package files
        "/composer.json": ("Composer Config Exposed", "low", "Package versions for CVE lookup"),
        "/package.json": ("Package.json Exposed", "low", "Frontend package versions"),
        "/yarn.lock": ("Yarn Lock Exposed", "low", "Exact dependency versions"),
        "/Gemfile": ("Ruby Gemfile Exposed", "low", "Dependency list"),

        # Sensitive directories
        "/.well-known/security.txt": ("Security Policy Found", "info", "Security contact info — useful"),
        "/server-status": ("Apache Server Status", "high", "Real-time server requests visible"),
        "/nginx_status": ("Nginx Status Exposed", "medium", "Connection stats"),
        "/_profiler": ("Symfony Profiler Exposed", "critical", "Full request/response data, SQL queries"),
        "/telescope": ("Laravel Telescope Exposed", "critical", "All requests, queries, jobs visible"),
        "/__clockwork": ("Clockwork Exposed", "high", "Profiler data exposed"),
    }

    def scan(self, target_url: str, scan_id: str, progress_callback=None, discovered_urls: list = None) -> List[Dict[str, Any]]:
        findings = []
        base_url = target_url.rstrip("/")
        
        # 1. Standard Root Checks
        root_findings = self._probe_paths(base_url, scan_id, progress_callback, 0, 80)
        findings.extend(root_findings)
        
        # 2. Deep Subdirectory Checks (React/Modern Apps often hide things in /api or /v1)
        if discovered_urls and len(discovered_urls) > 1:
            if progress_callback: progress_callback("Probing discovered subdirectories for hidden leaks...", 80)
            
            # Extract unique folders
            from urllib.parse import urljoin
            unique_folders = {urljoin(u, '.') for u in discovered_urls[:30] if urljoin(u, '.') != base_url + "/"}
            
            PRIORITY_FILES = {
                "/.env": self.EXPOSED_FILES["/.env"],
                "/.git/config": self.EXPOSED_FILES["/.git/config"],
                "/backup.sql": self.EXPOSED_FILES["/backup.sql"],
                "/config.json": self.EXPOSED_FILES["/config.json"],
            }
            
            for i, folder in enumerate(list(unique_folders)[:5]):
                folder_url = folder.rstrip("/")
                deep_findings = self._probe_paths(folder_url, scan_id, None, 0, 0, PRIORITY_FILES)
                findings.extend(deep_findings)

        if progress_callback: progress_callback("Resource scanning complete.", 100)
        return findings

    def _probe_paths(self, base_url: str, scan_id: str, progress_callback, start_pct: int, end_pct: int, files_to_check: dict = None) -> List[Dict[str, Any]]:
        findings = []
        target_files = files_to_check or self.EXPOSED_FILES
        
        for i, (path, (vuln_type, severity, desc)) in enumerate(target_files.items()):
            if progress_callback:
                progress_callback(f"Probing {base_url}{path}...", start_pct + int((i/len(target_files)) * (end_pct - start_pct)))
                
            try:
                full_url = base_url + path
                r = requests.get(full_url, timeout=5, allow_redirects=False)

                if r.status_code == 200 and len(r.content) > 10:
                    text_content = r.text
                    if "<html" in text_content.lower() or "<!doctype html" in text_content.lower():
                        continue
                        
                    is_real = True
                    if ".env" in path:
                        is_real = any(k in text_content for k in ["APP_KEY", "DB_PASSWORD", "SECRET", "API_KEY", "TOKEN", "="])
                    elif ".git" in path:
                        is_real = "ref:" in text_content or "[core]" in text_content

                    if is_real:
                        findings.append({
                            "scan_id": uuid.UUID(scan_id),
                            "vuln_type": vuln_type,
                            "severity": severity,
                            "category": "Data Exposure" if severity != "info" else "Config & Recon",
                            "evidence": f"Sensitive file accessible at {full_url}",
                            "description": desc,
                            "url": full_url,
                            "attack_worked": True,
                            "was_attempted": True,
                            "tool_source": "exposed_resource_scanner",
                            "owasp_category": "A05:2021 - Security Misconfiguration",
                            "attack_name": "Direct File Access",
                        })
            except:
                continue
        return findings
