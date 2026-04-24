export interface AttackVector {
  id: string;
  name: string;
  category: "Injection" | "Access Control" | "Auth & Session" | "Config & Recon" | "Data Exposure";
  description: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  engine: string;
}

export const attackData: AttackVector[] = [
  // Injection
  {
    id: "sqli",
    name: "SQL Injection (SQLi)",
    category: "Injection",
    description: "Testing for Blind, Error-based, and Union-based SQL injection in parameters and headers.",
    severity: "Critical",
    engine: "ZAP, Sqlmap, Semgrep"
  },
  {
    id: "xss-reflected",
    name: "Reflected XSS",
    category: "Injection",
    description: "Injecting scripts into URL parameters that execute when a victim clicks a crafted link.",
    severity: "High",
    engine: "XSStrike, ZAP, Nuclei"
  },
  {
    id: "tech-cve",
    name: "Known Technology Exploits (CVE)",
    category: "Config & Recon",
    description: "Automatic lookup of public CVEs for detected server versions (Nginx, PHP, etc.).",
    severity: "High",
    engine: "CVE Intel Lookup, NVD API"
  },
  {
    id: "xss-stored",
    name: "Stored XSS",
    category: "Injection",
    description: "Testing if malicious scripts can be saved on the server and served to other users.",
    severity: "High",
    engine: "ZAP, Semgrep"
  },
  {
    id: "os-cmd-injection",
    name: "OS Command Injection",
    category: "Injection",
    description: "Attempting to execute operating system commands via vulnerable application inputs.",
    severity: "Critical",
    engine: "Commix, ZAP, Bandit"
  },
  {
    id: "ssrf",
    name: "Server-Side Request Forgery",
    category: "Injection",
    description: "Abusing server functionality to make requests to internal or external resources.",
    severity: "High",
    engine: "ZAP, Nuclei, Semgrep"
  },
  {
    id: "ssti",
    name: "Server-Side Template Injection",
    category: "Injection",
    description: "Injecting malicious payloads into web templates (Jinja2, Mako, Twig).",
    severity: "High",
    engine: "ZAP, Nuclei, Semgrep"
  },
  {
    id: "nosql-injection",
    name: "NoSQL Injection",
    category: "Injection",
    description: "Testing for query bypasses in NoSQL databases like MongoDB.",
    severity: "High",
    engine: "ZAP, Semgrep"
  },
  {
    id: "xpath-injection",
    name: "XPath / XML Injection",
    category: "Injection",
    description: "Injecting malicious XML queries to extract data from XML databases.",
    severity: "Medium",
    engine: "ZAP, Semgrep"
  },

  // Access Control
  {
    id: "path-traversal",
    name: "Path Traversal",
    category: "Access Control",
    description: "Testing for '../' patterns to access sensitive files outside the web root.",
    severity: "High",
    engine: "ZAP, Nuclei, Semgrep"
  },
  {
    id: "directory-browsing",
    name: "Directory Listing",
    category: "Access Control",
    description: "Checking if server configurations allow users to list file directories.",
    severity: "Medium",
    engine: "ZAP, Nikto"
  },
  {
    id: "open-redirect",
    name: "Open Redirect",
    category: "Access Control",
    description: "Testing if URL parameters can be used to redirect users to malicious domains.",
    severity: "Medium",
    engine: "ZAP, Nuclei, Semgrep"
  },
  {
    id: "idor",
    name: "IDOR (Insecure Direct Object Ref)",
    category: "Access Control",
    description: "Checking if changing IDs in URLs allows unauthorized access to other users' data.",
    severity: "High",
    engine: "ZAP, Manual Logic Scan"
  },
  {
    id: "http-smuggling",
    name: "HTTP Request Smuggling",
    category: "Access Control",
    description: "Abusing proxy rules to hide a second malformed request inside a normal one, bypassing routing.",
    severity: "Critical",
    engine: "Smuggling Detector, Raw Sockets"
  },

  // Auth & Session
  {
    id: "csrf",
    name: "Cross-Site Request Forgery",
    category: "Auth & Session",
    description: "Verifying if actions can be performed on behalf of a user without their consent.",
    severity: "High",
    engine: "ZAP, CORS Tester, Semgrep"
  },
  {
    id: "broken-auth",
    name: "Broken Authentication",
    category: "Auth & Session",
    description: "Auditing session management, JWT tokens, and weak login mechanisms.",
    severity: "High",
    engine: "ZAP, Semgrep"
  },
  {
    id: "brute-force",
    name: "Brute-Force Resilience",
    category: "Auth & Session",
    description: "Testing if login forms have rate-limiting or account lockout protections.",
    severity: "Medium",
    engine: "Stress Tester, ZAP"
  },
  {
    id: "insecure-cookies",
    name: "Insecure Cookie Flags",
    category: "Auth & Session",
    description: "Checking for missing HttpOnly, Secure, and SameSite attributes on sensitive cookies.",
    severity: "Low",
    engine: "Cookie Auditor, ZAP"
  },

  // Config & Recon
  {
    id: "cors-misconfig",
    name: "CORS Misconfiguration",
    category: "Config & Recon",
    description: "Testing for reflected Origin headers and dangerous Access-Control-Allow-Credentials.",
    severity: "Medium",
    engine: "CORS Tester, Semgrep"
  },
  {
    id: "ssl-weakness",
    name: "Weak SSL/TLS Protocols",
    category: "Config & Recon",
    description: "Identifying end-of-life TLS versions and weak cipher suites.",
    severity: "Medium",
    engine: "SSL Auditor, Nikto"
  },
  {
    id: "email-spoofing",
    name: "Email Spoofing (SPF/DMARC)",
    category: "Config & Recon",
    description: "Verifying DNS records to prevent brand impersonation via email.",
    severity: "High",
    engine: "Email Intel Service"
  },
  {
    id: "subdomain-takeover",
    name: "Subdomain Takeover",
    category: "Config & Recon",
    description: "Checking for CNAME entries pointing to abandoned third-party services.",
    severity: "High",
    engine: "Subdomain Recon"
  },
  {
    id: "tech-fingerprint",
    name: "Technology Version Leaks",
    category: "Config & Recon",
    description: "Detecting exposed server headers and technology versions for targeted attacks.",
    severity: "Low",
    engine: "Tech Fingerprint, Nikto"
  },

  // Data Exposure
  {
    id: "hardcoded-secrets",
    name: "Hardcoded Secrets",
    category: "Data Exposure",
    description: "Scanning files and repositories for API keys, AWS credentials, and private keys.",
    severity: "Critical",
    engine: "Secret Sentinel, Semgrep"
  },
  {
    id: "error-disclosure",
    name: "Error Disclosure",
    category: "Data Exposure",
    description: "Analyzing if application errors leak stack traces or system information.",
    severity: "Low",
    engine: "ZAP, Nikto"
  },
  {
    id: "file-discovery",
    name: "Sensitive File Discovery",
    category: "Data Exposure",
    description: "Probing for exposed configuration files (.env), repositories (.git), or database backups.",
    severity: "Critical",
    engine: "Exposed Resource Scanner, FFUF"
  },
  {
    id: "dns-rebinding",
    name: "DNS Rebinding",
    category: "Config & Recon",
    description: "Abusing DNS resolution to point to internal IP ranges, bypassing the Same-Origin Policy (SOP).",
    severity: "Critical",
    engine: "Network Layer Penetration"
  },
  {
    id: "dangerous-ports",
    name: "Dangerous Port Exposure",
    category: "Config & Recon",
    description: "Identifying open sensitive ports (Redis, MySQL, Docker, etc.) exposed to the public internet.",
    severity: "Critical",
    engine: "Network Layer Penetration, Nmap"
  },
  {
    id: "udp-exposure",
    name: "UDP Service Exposure",
    category: "Config & Recon",
    description: "Probing for exposed UDP services like SNMP or DNS that leak network topology information.",
    severity: "High",
    engine: "Network Layer Penetration"
  },
  {
    id: "database-public-access",
    name: "Unauthenticated Database Access",
    category: "Config & Recon",
    description: "Detecting publicly accessible MongoDB, Redis, or Elasticsearch instances with no password protection.",
    severity: "Critical",
    engine: "Database & Admin Sentinel"
  },
  {
    id: "exposed-admin-console",
    name: "Exposed Admin Console",
    category: "Access Control",
    description: "Probing for administrative panels (Jenkins, Kibana, phpMyAdmin) that are exposed to the public internet.",
    severity: "Critical",
    engine: "Database & Admin Sentinel, ZAP"
  },
  {
    id: "interaction-leak",
    name: "Interaction-Driven Data Leak",
    category: "Data Exposure",
    description: "Capturing sensitive environment variables or stack traces triggered specifically by user interactions (clicking/typing).",
    severity: "High",
    engine: "Aggressive Interaction Bot"
  },
  {
    id: "fuzz-triggered-crash",
    name: "Fuzz-Triggered Server Collapse",
    category: "Auth & Session",
    description: "Triggering 500-level server panics by injecting specialized payloads into authentication and profile forms.",
    severity: "High",
    engine: "Aggressive Interaction Bot"
  },
  {
    id: "browser-secret-leak",
    name: "Client-Side Secret Exposure",
    category: "Data Exposure",
    description: "Detecting API keys, passwords, or tokens that are being logged to the browser's console.",
    severity: "High",
    engine: "Console Error Harvester"
  },
  {
    id: "js-stack-trace",
    name: "JS Stack Trace Exposure",
    category: "Data Exposure",
    description: "Exposure of internal application structure and file paths via unhandled Javascript exceptions.",
    severity: "Medium",
    engine: "Console Error Harvester"
  },
  {
    id: "visual-deception",
    name: "Visual Deception & Dark Patterns",
    category: "Data Exposure",
    description: "AI-driven analysis of UI elements that use psychological manipulation (dark patterns) or fake security indicators.",
    severity: "Medium",
    engine: "Visual Intelligence Bot"
  },
  {
    id: "interactive-sqli",
    name: "Interactive Database Breach",
    category: "Injection",
    description: "Full database compromise achieved via interactive form discovery and automated SQLMap exploitation (Hacker Simulation).",
    severity: "Critical",
    engine: "Aggressive Interaction Bot + SQLMap"
  },
  {
    id: "recursive-recon",
    name: "Recursive Surface Discovery",
    category: "Config & Recon",
    description: "Mapping of hidden application states and components that are unreachable by standard static crawlers.",
    severity: "Medium",
    engine: "Aggressive Interaction Bot"
  },
  {
    id: "pii-overexposure",
    name: "PII Data Over-exposure (API)",
    category: "Data Exposure",
    description: "Detecting unmasked sensitive information (SSNs, password hashes, secrets) being leaked through JSON API responses.",
    severity: "High",
    engine: "Aggressive Interaction Bot (Forensic Monitor)"
  },
  {
    id: "storage-secrets",
    name: "Insecure Client-Side Storage",
    category: "Data Exposure",
    description: "Scanning localStorage and sessionStorage for JWTs, API keys, or raw passwords that remain vulnerable to theft.",
    severity: "Medium",
    engine: "Aggressive Interaction Bot (Storage Auditor)"
  },
  {
    id: "idor-neighbor",
    name: "Logical IDOR Neighbor Probing",
    category: "Access Control",
    description: "Automated probing for horizontal privilege escalation by incrementing/decrementing numeric resource IDs in URLs.",
    severity: "High",
    engine: "Aggressive Interaction Bot"
  },
  {
    id: "global-debug-leak",
    name: "Client-Side Debug Logic Leak",
    category: "Config & Recon",
    description: "Identifying exposed 'is_admin' or 'debug' flags in the global window object that can be tampered with by an attacker.",
    severity: "Medium",
    engine: "Aggressive Interaction Bot"
  }
];
