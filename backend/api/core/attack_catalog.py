from __future__ import annotations

from typing import Dict, List, TypedDict


class AttackDefinition(TypedDict):
    id: str
    name: str
    category: str
    severity: str
    tool: str
    description: str


SCAN_MODES = {"custom", "complete"}


ATTACK_CATALOG: Dict[str, List[AttackDefinition]] = {
    "url": [
        {"id": "tech_fingerprint", "name": "Technology Fingerprinting", "category": "Recon", "severity": "info", "tool": "tech_fingerprint", "description": "Identify frameworks, stacks, CDN and WAF posture."},
        {"id": "visual_bot", "name": "Visual Recon Bot", "category": "Recon", "severity": "info", "tool": "visual_bot", "description": "Capture browser-side visual security signals."},
        {"id": "cve_intel", "name": "CVE Intelligence", "category": "Intel", "severity": "medium", "tool": "nvd_intel", "description": "Map detected versions to known CVEs."},
        {"id": "email_security", "name": "Email Security Audit", "category": "Config", "severity": "medium", "tool": "email_security", "description": "Check SPF, DKIM and DMARC issues."},
        {"id": "cors_security", "name": "CORS Misconfiguration Testing", "category": "Web", "severity": "high", "tool": "cors_security", "description": "Test permissive and unsafe CORS behavior."},
        {"id": "subdomain_enum", "name": "Subdomain Enumeration", "category": "Recon", "severity": "medium", "tool": "subdomain_enum", "description": "Discover external attack surface on subdomains."},
        {"id": "network_layer", "name": "Network Layer Probe", "category": "Network", "severity": "high", "tool": "network_layer", "description": "Identify exposed network services and weaknesses."},
        {"id": "database_exposure", "name": "Database Exposure Scan", "category": "Data", "severity": "high", "tool": "db_exposure", "description": "Detect publicly reachable database risks."},
        {"id": "breach_bot", "name": "Credential Breach Intelligence", "category": "Identity", "severity": "high", "tool": "breach_bot", "description": "Check leaked credentials and breached identities."},
        {"id": "resource_exposure", "name": "Exposed Resource Discovery", "category": "Recon", "severity": "medium", "tool": "resource_exposure", "description": "Find exposed files, panels and sensitive assets."},
        {"id": "dependency_confusion", "name": "Dependency Confusion Probe", "category": "Supply Chain", "severity": "high", "tool": "dependency_confusion", "description": "Assess package namespace takeover exposure."},
        {"id": "port_scan", "name": "Port and Service Discovery", "category": "Network", "severity": "medium", "tool": "nmap", "description": "Run host and port reconnaissance."},
        {"id": "ssl_tls", "name": "SSL/TLS Hardening Audit", "category": "Crypto", "severity": "medium", "tool": "ssl", "description": "Validate certificate and TLS configuration quality."},
        {"id": "cookie_security", "name": "Cookie Security Flags", "category": "Session", "severity": "medium", "tool": "cookies", "description": "Evaluate Secure/HttpOnly/SameSite protections."},
        {"id": "content_discovery", "name": "Content Discovery Fuzzing", "category": "Web", "severity": "medium", "tool": "ffuf_gobuster", "description": "Discover hidden routes and sensitive paths."},
        {"id": "zap_baseline", "name": "OWASP ZAP Active Scan", "category": "Web", "severity": "high", "tool": "zap", "description": "Run active DAST probing using ZAP."},
        {"id": "js_deep_scan", "name": "JavaScript Deep Scan", "category": "Web", "severity": "medium", "tool": "js_deep", "description": "Inspect client-side scripts for exploitable patterns."},
        {"id": "param_extractor", "name": "Parameter & Endpoint Extraction", "category": "Recon", "severity": "info", "tool": "param_extractor", "description": "Extract attackable parameters and routes."},
        {"id": "auth_strength", "name": "Authentication Strength Audit", "category": "Identity", "severity": "high", "tool": "auth_strength", "description": "Probe login and auth policy weaknesses."},
        {"id": "redirect_chain", "name": "Redirect Chain Analysis", "category": "Web", "severity": "medium", "tool": "redirect_chain", "description": "Detect unsafe redirects and chain abuse."},
        {"id": "nuclei", "name": "Nuclei Template Exploit Checks", "category": "Web", "severity": "high", "tool": "nuclei", "description": "Execute template-driven vulnerability checks."},
        {"id": "sqlmap", "name": "SQL Injection Deep Probe", "category": "Injection", "severity": "critical", "tool": "sqlmap", "description": "Attempt SQLi exploitation on discovered inputs."},
        {"id": "xsstrike", "name": "Advanced XSS Probe", "category": "Injection", "severity": "high", "tool": "xsstrike", "description": "Perform reflected and DOM XSS attack checks."},
        {"id": "commix", "name": "Command Injection Probe", "category": "Injection", "severity": "critical", "tool": "commix", "description": "Test command execution vectors."},
        {"id": "smuggling", "name": "HTTP Request Smuggling", "category": "Protocol", "severity": "high", "tool": "smuggling", "description": "Probe front-end/back-end parser desync issues."},
        {"id": "nikto", "name": "Web Server Misconfig Audit", "category": "Config", "severity": "medium", "tool": "nikto", "description": "Check outdated server paths and weak defaults."},
        {"id": "stress_test", "name": "Stress & Resilience Testing", "category": "Availability", "severity": "medium", "tool": "stress", "description": "Evaluate service resilience under high load."},
        {"id": "browser_dos", "name": "Browser DoS Probe", "category": "Availability", "severity": "medium", "tool": "browser_dos", "description": "Test browser-focused denial-of-service vectors."},
    ],
    "zip": [
        {"id": "semgrep", "name": "Semgrep SAST Rules", "category": "Code", "severity": "high", "tool": "semgrep", "description": "Static pattern matching for vulnerable code paths."},
        {"id": "gitleaks", "name": "Gitleaks Secret Scan", "category": "Secrets", "severity": "high", "tool": "gitleaks", "description": "Detect committed tokens and credentials."},
        {"id": "trufflehog", "name": "TruffleHog Secret Scan", "category": "Secrets", "severity": "high", "tool": "trufflehog", "description": "Detect high-entropy and verified leaked secrets."},
        {"id": "bandit", "name": "Bandit Python Audit", "category": "Language", "severity": "medium", "tool": "bandit", "description": "Python-focused security linting."},
        {"id": "trivy", "name": "Trivy Dependency Scan", "category": "Dependency", "severity": "high", "tool": "trivy", "description": "Dependency and package vulnerability checks."},
        {"id": "osv_scanner", "name": "OSV Vulnerability Lookup", "category": "Dependency", "severity": "high", "tool": "osv", "description": "Query Google OSV advisory intelligence."},
        {"id": "eslint_security", "name": "ESLint Security Rules", "category": "Language", "severity": "medium", "tool": "eslint_security", "description": "JavaScript/TypeScript security anti-pattern checks."},
        {"id": "auth_logic_checker", "name": "Auth Logic Checker", "category": "Business Logic", "severity": "high", "tool": "auth_logic", "description": "Detect broken auth logic and bypass patterns."},
        {"id": "crypto_auditor", "name": "Cryptography Auditor", "category": "Crypto", "severity": "high", "tool": "crypto", "description": "Find weak cryptographic implementations."},
        {"id": "input_validation", "name": "Input Validation Checker", "category": "Injection", "severity": "high", "tool": "input_validation", "description": "Detect unsanitized input and taint flows."},
        {"id": "redos_detector", "name": "ReDoS Detector", "category": "Regex", "severity": "medium", "tool": "redos", "description": "Find catastrophic regex patterns."},
        {"id": "idor_detector", "name": "IDOR Pattern Detector", "category": "Access Control", "severity": "high", "tool": "idor", "description": "Detect insecure direct object reference logic."},
        {"id": "error_handler_checker", "name": "Error Handling Audit", "category": "Config", "severity": "medium", "tool": "error_audit", "description": "Find information disclosure via errors."},
        {"id": "race_condition_detector", "name": "Race Condition Detector", "category": "Concurrency", "severity": "medium", "tool": "race_audit", "description": "Detect unsafe concurrent state access."},
        {"id": "deserialization_detector", "name": "Deserialization Detector", "category": "Injection", "severity": "high", "tool": "deser_audit", "description": "Identify unsafe object deserialization."},
        {"id": "credential_deep_scanner", "name": "Credential Deep Scanner", "category": "Secrets", "severity": "high", "tool": "cred_audit", "description": "Deep hardcoded credential detection."},
        {"id": "anti_pattern_detector", "name": "Security Anti-pattern Detector", "category": "Code", "severity": "medium", "tool": "anti_pattern_audit", "description": "Detect risky implementation shortcuts."},
        {"id": "sql_syntax_checker", "name": "SQL Syntax Security Checker", "category": "Injection", "severity": "high", "tool": "sql_syntax_checker", "description": "Find unsafe query construction patterns."},
        {"id": "endpoint_auditor", "name": "API Endpoint Auditor", "category": "API", "severity": "high", "tool": "endpoint_auditor", "description": "Audit endpoint authorization and exposure."},
        {"id": "frontend_checker", "name": "Frontend Security Checker", "category": "Frontend", "severity": "medium", "tool": "frontend_checker", "description": "Detect browser-side security misconfigurations."},
        {"id": "trust_boundary_checker", "name": "Trust Boundary Checker", "category": "Architecture", "severity": "high", "tool": "trust_boundary_checker", "description": "Detect unsafe trust transitions across layers."},
        {"id": "docker_security_scanner", "name": "Docker/K8s Security Scanner", "category": "Infrastructure", "severity": "high", "tool": "docker_scanner", "description": "Audit container and orchestrator security posture."},
        {"id": "dependency_health_scanner", "name": "Dependency Health Scanner", "category": "Dependency", "severity": "medium", "tool": "dependency_health", "description": "Find stale and risky dependency hygiene."},
        {"id": "logging_security_checker", "name": "Logging Security Checker", "category": "Observability", "severity": "medium", "tool": "logging_checker", "description": "Detect sensitive-data logging issues."},
        {"id": "session_management_checker", "name": "Session Management Checker", "category": "Session", "severity": "high", "tool": "session_checker", "description": "Audit cookie/session lifecycle weaknesses."},
        {"id": "xxe_detector", "name": "XXE Detector", "category": "Injection", "severity": "high", "tool": "xxe_detector", "description": "Detect XML external entity vulnerabilities."},
        {"id": "webhook_security_checker", "name": "Webhook Security Checker", "category": "Integration", "severity": "medium", "tool": "webhook_checker", "description": "Audit callback signature and replay defenses."},
    ],
}

ATTACK_CATALOG["github"] = ATTACK_CATALOG["zip"]


def get_attack_catalog() -> Dict[str, List[AttackDefinition]]:
    return ATTACK_CATALOG


def get_attack_ids(scan_type: str) -> List[str]:
    return [entry["id"] for entry in ATTACK_CATALOG.get(scan_type, [])]


def normalize_scan_mode(value: str | None) -> str:
    mode = (value or "complete").strip().lower()
    if mode not in SCAN_MODES:
        raise ValueError("scan_mode must be one of: custom, complete")
    return mode


def normalize_selected_attacks(scan_type: str, selected_attacks: List[str] | None) -> List[str]:
    if not selected_attacks:
        return []
    allowed = set(get_attack_ids(scan_type))
    normalized: List[str] = []
    for attack_id in selected_attacks:
        if attack_id in allowed and attack_id not in normalized:
            normalized.append(attack_id)
    return normalized


def resolve_selected_attacks(scan_type: str, scan_mode: str | None, selected_attacks: List[str] | None) -> tuple[str, List[str]]:
    mode = normalize_scan_mode(scan_mode)
    normalized = normalize_selected_attacks(scan_type, selected_attacks)
    if mode == "complete":
        return mode, get_attack_ids(scan_type)
    if not normalized:
        raise ValueError("At least one attack must be selected for custom mode")
    return mode, normalized
