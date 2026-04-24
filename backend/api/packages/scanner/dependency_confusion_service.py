import requests
import json
import uuid
import logging
import re
from typing import List, Dict, Any
from urllib.parse import urlparse, urljoin

logger = logging.getLogger(__name__)

class DependencyConfusionService:
    """
    Supply Chain Security Scanner.
    Detects exposed package manifests and cross-references private dependencies 
    with public registries to identify Dependency Confusion (CI/CD hijacking) risks.
    """

    MANIFESTS = {
        "/package.json": "npm",
        "/requirements.txt": "pip",
        "/composer.json": "php",
        "/package-lock.json": "npm"
    }

    SUSPICIOUS_KEYWORDS = ["internal", "private", "corp", "local", "dev-", "stage-", "prod-", "office"]

    def scan(self, target_url: str, scan_id: str, discovered_urls: List[str] = None, progress_callback=None) -> List[Dict[str, Any]]:
        findings = []
        base_url = target_url.rstrip("/")
        
        # 1. Collect candidate folders (root + discovered subdirectories)
        targets = {base_url}
        if discovered_urls:
            for url in discovered_urls[:20]:
                folder = urljoin(url, '.')
                if urlparse(folder).netloc == urlparse(base_url).netloc:
                    targets.add(folder.rstrip("/"))

        total = len(targets) * len(self.MANIFESTS)
        current = 0

        for target in targets:
            for path, ecosystem in self.MANIFESTS.items():
                current += 1
                if progress_callback:
                    progress_callback(f"📦 Checking {ecosystem} manifest at {urlparse(target).path or '/'}{path}", 
                                      int((current/total) * 100))
                
                manifest_url = target + path
                findings.extend(self._scan_manifest(manifest_url, scan_id, ecosystem))
        
        return findings

    def _scan_manifest(self, url: str, scan_id: str, ecosystem: str) -> List[Dict[str, Any]]:
        findings = []
        try:
            r = requests.get(url, timeout=10, verify=False)
            if r.status_code != 200:
                return []

            content = r.text
            packages = []

            if ecosystem == "npm":
                packages = self._parse_npm(content)
            elif ecosystem == "pip":
                packages = self._parse_pip(content)
            elif ecosystem == "php":
                packages = self._parse_php(content)

            for package in list(set(packages))[:50]: # Limit scan to avoid rate limits
                if self._is_suspicious(package):
                    if self._check_registry(package, ecosystem):
                        # Package is PRIVATE-sounding and NOT on public registry -> Vulnerable
                        findings.append(self._create_finding(url, package, scan_id, ecosystem))
                        
        except Exception as e:
            logger.debug(f"Manifest scan failed for {url}: {e}")
            
        return findings

    def _parse_npm(self, content: str) -> List[str]:
        try:
            data = json.loads(content)
            deps = []
            for sect in ["dependencies", "devDependencies", "peerDependencies"]:
                deps.extend(list(data.get(sect, {}).keys()))
            return deps
        except: return []

    def _parse_pip(self, content: str) -> List[str]:
        # Simple regex for requirements.txt (e.g., package-name==1.2.3)
        return re.findall(r'^([a-zA-Z0-9_\-\[\]]+)', content, re.MULTILINE)

    def _parse_php(self, content: str) -> List[str]:
        try:
            data = json.loads(content)
            deps = []
            for sect in ["require", "require-dev"]:
                deps.extend(list(data.get(sect, {}).keys()))
            return deps
        except: return []

    def _is_suspicious(self, package: str) -> bool:
        # Check for keywords or scoped packages that look internal
        package_lower = package.lower()
        if any(kw in package_lower for kw in self.SUSPICIOUS_KEYWORDS):
            return True
        # If it's a scoped package (e.g. @myorg/pkg) but looks unique
        if package_lower.startswith("@") and "/" in package_lower:
            return True
        return False

    def _check_registry(self, package: str, ecosystem: str) -> bool:
        """Returns True if the package is NOT found on the public registry (indicating it's registerable)."""
        try:
            if ecosystem == "npm":
                url = f"https://registry.npmjs.org/{package}"
            elif ecosystem == "pip":
                url = f"https://pypi.org/pypi/{package}/json"
            elif ecosystem == "php":
                url = f"https://packagist.org/packages/{package}.json"
            else:
                return False

            r = requests.get(url, timeout=5)
            # 404 means the package is NOT public -> susceptible to dependency confusion hijacking
            return r.status_code == 404
        except:
            return False

    def _create_finding(self, url: str, package: str, scan_id: str, ecosystem: str) -> Dict[str, Any]:
        registry_name = "NPM" if ecosystem == "npm" else "PyPI" if ecosystem == "pip" else "Packagist"
        return {
            "scan_id": uuid.UUID(scan_id),
            "vuln_type": "Dependency Confusion Attack Vector",
            "severity": "critical",
            "category": "Supply Chain",
            "url": url,
            "evidence": f"Internal package '{package}' in {url} is NOT registered on public {registry_name} registry.",
            "description": f"An attacker could publish a malicious version of '{package}' to the public {registry_name} registry. Due to how many build tools work, your CI/CD pipeline might prioritize the public malicious version over your internal one, resulting in remote code execution during the build process.",
            "layman_explanation": f"Your project uses a private code library named '{package}'. However, this name is currently 'available' on the public internet. If a hacker registers that name before you do, your servers might accidentally download the hacker's code instead of your own library the next time you build the app.",
            "attack_worked": True,
            "was_attempted": True,
            "tool_source": "dependency_confusion_engine",
            "owasp_category": "A08:2021 - Software and Data Integrity Failures",
            "money_loss_min": 100000,
            "money_loss_max": 100000000,
            "attack_name": "Dependency Hijacking / Supply Chain Attack",
            "quick_fix": f"Immediately register the package name '{package}' on the public {registry_name} registry (as a placeholder) or use a scoped namespace and ensure your registry configuration prioritizes your internal server."
        }
