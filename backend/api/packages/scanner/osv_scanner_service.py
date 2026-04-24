import subprocess
import json
import logging
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

class OSVScannerService:
    """
    Service to run Google's OSV-Scanner for identifying vulnerable dependencies.
    """

    def scan(self, code_path: str, scan_id: str, on_progress) -> List[Dict[str, Any]]:
        on_progress("🛡️ Running OSV-Scanner (Google Vulnerability DB)...", 78, tool="osv_scanner")
        
        # We output to JSON for parsing
        cmd = [
            "osv-scanner",
            "--json",
            "--recursive",
            code_path
        ]

        try:
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
            # OSV-Scanner returns non-zero if vulnerabilities are found, so we don't check returncode here
            if not result.stdout.strip():
                return []
                
            return self._parse(result.stdout, scan_id)
        except subprocess.TimeoutExpired:
            logger.warning(f"OSV-Scanner timed out for {code_path}")
            return []
        except Exception as e:
            logger.error(f"OSV-Scanner failed: {e}")
            return []

    def _parse(self, output: str, scan_id: str) -> List[Dict[str, Any]]:
        findings = []
        try:
            data = json.loads(output)
        except json.JSONDecodeError:
            return []

        # OSV-Scanner JSON structure:
        # { "results": [ { "packages": [ { "package": {...}, "vulnerabilities": [...] } ] } ] }
        for res in data.get("results", []):
            source_path = res.get("source", {}).get("path", "")
            
            for pkg_info in res.get("packages", []):
                pkg = pkg_info.get("package", {})
                pkg_name = pkg.get("name", "unknown")
                pkg_ver = pkg.get("version", "unknown")
                pkg_ecosystem = pkg.get("ecosystem", "unknown")

                for vuln in pkg_info.get("vulnerabilities", []):
                    vuln_id = vuln.get("id", "Unknown CVE")
                    summary = vuln.get("summary", vuln.get("details", "No details provided"))
                    severity = self._map_severity(vuln.get("database_specific", {}).get("severity", "MEDIUM"))
                    
                    findings.append({
                        "scan_id": scan_id,
                        "vuln_type": "Vulnerable Dependency",
                        "severity": severity,
                        "category": "sca",
                        "file_path": source_path,
                        "url": None,
                        "evidence": f"Package: {pkg_name}@{pkg_ver} ({pkg_ecosystem}). Vulnerability: {vuln_id}",
                        "description": f"The dependency {pkg_name} version {pkg_ver} is vulnerable to {vuln_id}. Summary: {summary}",
                        "attack_worked": True,
                        "was_attempted": True,
                        "tool_source": "osv_scanner",
                        "cve_id": vuln_id if vuln_id.startswith("CVE") else None,
                        "owasp_category": "A06:2021 - Vulnerable and Outdated Components",
                        "money_loss_min": 1000,
                        "money_loss_max": 100000,
                        "attack_name": f"Dependency Exploit: {pkg_name}",
                        "quick_fix": f"Update {pkg_name} to a non-vulnerable version as indicated in the OSV database."
                    })

        return findings

    def _map_severity(self, osv_sev: str) -> str:
        s = osv_sev.upper()
        if "CRITICAL" in s: return "critical"
        if "HIGH" in s: return "high"
        if "MEDIUM" in s: return "medium"
        if "LOW" in s: return "low"
        return "medium"
