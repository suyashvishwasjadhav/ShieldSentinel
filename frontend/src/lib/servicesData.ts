import { 
  Shield, Zap, Cpu, Search, Lock, Mail, Globe, 
  Terminal, Database, Key, Code, HardDrive, 
  Activity, AlertCircle, FileSearch, Bug, 
  BarChart3, Layers, Fingerprint, Network,
  Smartphone, Share2, Eye, ShieldAlert, ZapOff,
  Sparkles, Cookie, Github, Box, ShieldCheck, 
  RefreshCw, ClipboardCheck, Ghost, Binary, 
  HardHat, ScanEye, FileCode2, Target, Scan
} from "lucide-react";

export interface ServiceDetail {
  id: string;
  name: string;
  category: "AI & Remediate" | "Scanning & Attack" | "Recon & Intel" | "Code & Performance";
  description: string;
  isLatest?: boolean;
  icon: any;
  color: string;
  details: {
    what: string;
    how: string;
    why: string;
    capabilities: string[];
  };
  tag?: string;
}

export const servicesData: ServiceDetail[] = [
  {
    id: "ai-fixer",
    name: "AI Code Fixer",
    category: "AI & Remediate",
    description: "Generates production-ready patches for detected vulnerabilities automatically.",
    icon: Sparkles,
    color: "#8b5cf6",
    details: {
      what: "A proprietary AI engine that analyzes vulnerable code snippets and generates non-breaking security fixes.",
      how: "Uses Large Language Models (LLMs) fine-tuned on secure coding patterns and CVE databases.",
      why: "Reduces 'Time to Fix' (MTTR) from days to minutes, allowing developers to apply patches with one click.",
      capabilities: [
        "Language-aware patch generation",
        "Contextual security analysis",
        "One-click implementation",
        "Regression-focused fixing"
      ]
    }
  },
  {
    id: "csrf-validator",
    name: "Anti-CSRF Validator",
    category: "Scanning & Attack",
    description: "Dedicated engine to verify the presence and robustness of Anti-CSRF tokens.",
    icon: RefreshCw,
    color: "#ec4899",
    details: {
      what: "A specialized sub-engine that audits all application forms and POST endpoints for Cross-Site Request Forgery protections.",
      how: "Simulates requests without tokens and with malformed tokens to check server-side enforcement.",
      why: "CSRF is a critical vulnerability that lets attackers perform actions on behalf of a logged-in user.",
      capabilities: [
        "Anti-CSRF token verification",
        "SameSite cookie policy audit",
        "Stateless CSRF protection testing"
      ]
    }
  },
  {
    id: "rate-limiter",
    name: "Rate Limit & Stress Tester",
    category: "Code & Performance",
    description: "Validates rate limiting enforcement and auth lockout policies under load.",
    icon: Activity,
    color: "#2dd4bf",
    details: {
      what: "A stress-test engine designed to find where an application fails under rapid-fire request conditions.",
      how: "Asynchronously fires thousands of requests to auth and API endpoints to trigger and verify rate-limiters.",
      why: "Ensures the application is resilient against both Brute-Force attacks and Denial of Service (DoS).",
      capabilities: [
        "Rate-limit threshold detection",
        "Auth lockout verification",
        "API quota enforcement check"
      ]
    }
  },
  {
    id: "cookie-security",
    name: "Cookie Security Auditor",
    category: "Scanning & Attack",
    description: "Deep audit of session cookies including HttpOnly, Secure, and SameSite flags.",
    icon: Cookie,
    color: "#f59e0b",
    details: {
      what: "Analyzes every cookie set by the application for secure attributes.",
      how: "Intercepts set-cookie headers during the crawling phase and validates against security best practices.",
      why: "Misconfigured cookies are the primary cause of Session Hijacking and XSS-based credential theft.",
      capabilities: [
        "HttpOnly/Secure flag verification",
        "SameSite policy validation",
        "Cookie entropy assessment"
      ]
    }
  },
  {
    id: "commix-engine",
    name: "OS Command Injection (Commix)",
    category: "Scanning & Attack",
    description: "Specialized engine for detecting and exploiting OS-level command injections.",
    icon: Terminal,
    color: "var(--accent)",
    details: {
      what: "An automated tool that finds command injection flaws in web applications.",
      how: "Attempts to 'break out' of application shells to execute OS commands (e.g., id, whoami).",
      why: "Command injection is one of the most dangerous vulnerabilities, often leading to full server takeover.",
      capabilities: [
        "Unix/Windows shell escapes",
        "Blind command injection",
        "Time-based payload verification"
      ]
    }
  },
  {
    id: "trivy-scanner",
    name: "Container & Image Guard",
    category: "Code & Performance",
    description: "Scans Docker images and container filesystems for OS vulnerabilities (Trivy).",
    icon: Box,
    color: "#3b82f6",
    details: {
      what: "An infrastructure-aware scanner that looks for 'N-day' vulnerabilities in base images and OS packages.",
      how: "Uses the Trivy engine to analyze the container's bill of materials (SBOM) and match against CVEs.",
      why: "Securing the code isn't enough; the underlying container often has high-severity OS bugs.",
      capabilities: [
        "Base image vulnerability scanning",
        "OS package dependency audit",
        "Misconfiguration detection"
      ]
    }
  },
  {
    id: "ai-layman",
    name: "AI Layman Explainer",
    category: "AI & Remediate",
    description: "Translates complex technical jargon into actionable business-level explanations.",
    icon: Eye,
    color: "#6366f1",
    details: {
      what: "An AI-powered translation layer that explains 'why a bug matters' to non-technical stakeholders.",
      how: "Contextualizes vulnerabilities by linking them to business risks and potential data loss scenarios.",
      why: "Bridge the gap between security teams and management for faster budget and priority approvals.",
      capabilities: [
        "Executive-level summaries",
        "Risk-to-business mapping",
        "Non-technical remediation steps"
      ]
    }
  },
  {
    id: "waf-gen",
    name: "WAF Rule Generator",
    category: "AI & Remediate",
    description: "Creates proactive firewall rules to block exploits before they reach your app.",
    icon: Shield,
    color: "#10b981",
    details: {
      what: "Generates custom Web Application Firewall (WAF) rules tailored to the specific vulnerabilities found during a scan.",
      how: "Outputs rules compatible with ModSecurity, AWS WAF, Cloudflare, and Azure WAF.",
      why: "Provides immediate 'virtual patching' while developers work on long-term code fixes.",
      capabilities: [
        "ModSecurity rule generation",
        "Cloudflare WAF integration",
        "Zero-day mitigation",
        "Regex-based pattern matching"
      ]
    }
  },
  {
    id: "port-intel",
    name: "Port & Tech Intelligence",
    category: "Recon & Intel",
    description: "Advanced analysis of infrastructure fingerprinting and service exposure.",
    icon: ScanEye,
    color: "#06b6d4",
    details: {
      what: "Combines fingerprinting and deep-dive technology analysis to map your entire infrastructure stack.",
      how: "Executes Nmap-style service discovery plus high-level technology fingerprinting (Wappalyzer logic).",
      why: "Knowing exactly what tech stack you're running helps target specific vulnerabilities faster.",
      capabilities: [
        "Tech stack identification",
        "Service version fingerprinting",
        "Exposed admin panel detection"
      ]
    }
  },
  {
    id: "email-intel",
    name: "Email Security Intel",
    category: "Recon & Intel",
    description: "Analyzes SPF, DMARC, and DKIM records to prevent brand spoofing and phishing.",
    icon: Mail,
    color: "#3b82f6",
    details: {
      what: "Analyzes your domain's DNS configurations to check for email authentication weaknesses.",
      how: "Performs recursive DNS lookups for SPF, DMARC, and MX records.",
      why: "Prevents attackers from impersonating your employees to send phishing emails (CEO Fraud).",
      capabilities: [
        "SPF record validation",
        "DMARC policy enforcement check",
        "MX configuration audit"
      ]
    },
    isLatest: true
  },
  {
    id: "zap-attacker",
    name: "ZAP Active Attacker",
    category: "Scanning & Attack",
    description: "Automated penetration testing engine for OWASP Top 10 vulnerabilities.",
    icon: Zap,
    color: "var(--accent)",
    details: {
      what: "An industrial-grade attack simulator that attempts to exploit common web vulnerabilities.",
      how: "Injects thousands of payloads to test for SQLi, XSS, CSRF, and broken access control.",
      why: "Identifies deep-seated logic flaws that simple scanners miss.",
      capabilities: [
        "SQL Injection simulation",
        "Cross-Site Scripting (XSS)",
        "Broken Authentication testing",
        "Sensitive data exposure audits"
      ]
    }
  },
  {
    id: "nuclei",
    name: "Nuclei Template Engine",
    category: "Scanning & Attack",
    description: "Advanced scanner for zero-days and latest CVEs using community templates.",
    icon: Cpu,
    color: "#8b5cf6",
    details: {
      what: "A fast, template-based vulnerability scanner focused on finding specific known exposures (CVEs).",
      how: "Uses YAML-based templates contributed by thousands of security researchers worldwide.",
      why: "Catches the latest 'N-day' vulnerabilities within hours of public disclosure.",
      capabilities: [
        "5000+ security templates",
        "Custom protocol testing",
        "Fast zero-day identification"
      ]
    }
  },
  {
    id: "ssl-audit",
    name: "SSL/TLS Auditor",
    category: "Recon & Intel",
    description: "Deep inspection of encryption protocols, certificates, and ciphers.",
    icon: Lock,
    color: "#ec4899",
    details: {
      what: "A thorough audit of your application's encrypted communications layer.",
      how: "Inspects certificate validity, chain of trust, and supported TLS versions/ciphers.",
      why: "Prevents Man-in-the-Middle (MitM) attacks and ensures compliance with PCI-DSS.",
      capabilities: [
        "End-of-life protocol detection",
        "Weak cipher suite identification",
        "Certificate expiration tracking"
      ]
    }
  },
  {
    id: "subdomain-recon",
    name: "Subdomain Discovery",
    category: "Recon & Intel",
    description: "Finds forgotten or dev subdomains that are often poorly secured.",
    icon: Search,
    color: "#06b6d4",
    details: {
      what: "Reconnaissance tool that maps your entire domain surface area to find forgotten assets and dangling pointers.",
      how: "Combines DNS bruteforcing with passive search engine logs and real-time CNAME takeover signature matching.",
      why: "Shadow IT and 'Dangling DNS' (pointing to deleted Heroku/S3 apps) are the #1 entry points for modern breaches.",
      capabilities: [
        "Recursive DNS discovery",
        "Subdomain Takeover detection (Github, S3, Heroku)",
        "Passive OSINT collection"
      ]
    }
  },
  {
    id: "secrets-scanner",
    name: "Secret Sentinel",
    category: "Code & Performance",
    description: "Scans code and infrastructure for leaked API keys and credentials.",
    icon: Key,
    color: "#eab308",
    details: {
      what: "Scans source code, public repo history, and environments for leaked 'secrets'.",
      how: "Uses pattern matching and high-entropy calculation to find passwords, AWS keys, etc.",
      why: "Prevents attackers from using your own credentials to access your cloud infra.",
      capabilities: [
        "800+ secret pattern types",
        "Github history analysis",
        "Credential high-entropy detection"
      ]
    }
  },
  {
    id: "semgrep-sast",
    name: "Semgrep & Bandit SAST",
    category: "Code & Performance",
    description: "Static analysis for insecure coding patterns in Python, JS, and more.",
    icon: Code,
    color: "#3b82f6",
    details: {
      what: "Combines Semgrep and Bandit to perform deep semantic analysis of source code without execution.",
      how: "Analyzes the Abstract Syntax Tree (AST) of the code to find insecure patterns like shell=True or hardcoded creds.",
      why: "Finds vulnerabilities during development before they ever reach production.",
      capabilities: [
        "Multi-language support",
        "Python specialized security audit",
        "Low false-positive rate"
      ]
    }
  },
  {
    id: "github-intel",
    name: "GitHub Repo Guard",
    category: "Code & Performance",
    description: "Audits repository configurations and branch protection policies.",
    icon: Github,
    color: "#ffffff",
    details: {
      what: "A security scanner that audits your organization's GitHub posture.",
      how: "Uses the GitHub GraphQL API to check for missing 2FA, weak branch protections, and public fork risks.",
      why: "Prevents code tampering and supply chain attacks by securing the 'source of truth'.",
      capabilities: [
        "Branch protection audit",
        "Linter bypass detection",
        "Public access monitoring"
      ]
    }
  },
  {
    id: "cve-lookup",
    name: "CVE Intel Lookup",
    category: "Recon & Intel",
    description: "Live cross-referencing of detected tech versions against the National Vulnerability Database (NVD).",
    icon: Bug,
    color: "#2dd4bf",
    details: {
      what: "A specialized intelligence engine that takes version strings from detected technologies and queries the global CVE database in real-time.",
      how: "Automatically maps identified products (Nginx, PHP, WordPress) to NIST CPE strings and fetches associated vulnerabilities via NVD API 2.0.",
      why: "Identification is useless without context. This tool tells you exactly which public exploits target your specific versions.",
      capabilities: [
        "Real-time NVD API 2.0 integration",
        "Automated CPE mapping",
        "CVSS risk scoring integration",
        "Outdated version alerting"
      ]
    },
    isLatest: true
  },
  {
    id: "cors-tester",
    name: "CORS Misconfiguration Tester",
    category: "Scanning & Attack",
    description: "Tests if any website can read your site's private API responses via Origin headers.",
    icon: Ghost,
    color: "#2dd4bf",
    details: {
      what: "Analyzes how the target API handles the 'Origin' header to detect insecure Cross-Origin Resource Sharing (CORS) policies.",
      how: "Sends crafted Origin headers like 'evil.com' and checks if the server reflects them with 'Access-Control-Allow-Credentials: true'.",
      why: "A misconfigured CORS header means an attacker's website can silently call your private APIs and steal user data.",
      capabilities: [
        "Insecure Origin reflection detection",
        "Credential leakage auditing",
        "Null origin bypass testing",
        "Preflight OPTIONS check"
      ]
    },
    isLatest: true
  },
  {
    id: "compliance-checker",
    name: "Compliance & Policy Auditor",
    category: "AI & Remediate",
    description: "Validates application surface against SOC2, GDPR, and HIPAA standards.",
    icon: ClipboardCheck,
    color: "#22c55e",
    details: {
      what: "A policy engine that maps technical findings to regulatory compliance frameworks.",
      how: "Cross-references scan output with standard audit requirements to generate gap reports.",
      why: "Helps your team pass security audits and stay compliant with data privacy laws.",
      capabilities: [
        "SOC2/HIPAA mapping",
        "GDPR data privacy checks",
        "Compliance GAP report generation"
      ]
    }
  },
  {
    id: "smuggling-detector",
    name: "HTTP Request Smuggling Detector",
    category: "Scanning & Attack",
    description: "Detects asynchronous request parsing vulnerabilities (CL.TE, TE.CL) using raw socket timing mechanics.",
    isLatest: true,
    icon: Bug,
    color: "#f97316",
    details: {
      what: "A specialized sub-engine using pure socket connections to find HTTP Request Smuggling flaws. By bypassing HTTP libraries, it tests real proxy forwarding layers.",
      how: "Sends dual-request 'poisons' with conflicting Content-Length and Transfer-Encoding headers. It measures millisecond timeouts to determine if a backend service was desynced.",
      why: "Request Smuggling lets attackers bypass WAFs, poison caches, and hijack the sessions of other random users on the platform.",
      capabilities: [
        "CL.TE & TE.CL desync testing",
        "TE.TE obfuscation (Tab, space, bad headers)",
        "HTTP/2 downgrades (H2.CL/H2.TE)",
        "Raw TCP timing analysis"
      ]
    }
  },
  {
    id: "auth-strength-tester",
    name: "Auth Strength & Policy Tester",
    category: "Scanning & Attack",
    description: "Probes login mechanisms for weak password policies, user enumeration, and lack of MFA.",
    isLatest: true,
    icon: Key,
    color: "#f43f5e",
    details: {
      what: "An active authentication auditor that goes beyond fuzzing to find systemic logic flaws in login processes.",
      how: "Submits intentional empty/weak payloads and analyzes error message delta to confirm user enumeration or missing rate-limits.",
      why: "Most scanners look for bugs in the code; this looks for bugs in the security policy (e.g., allowing 'password123' or infinite brute-force).",
      capabilities: [
        "User enumeration detection",
        "Brute-force resilience testing",
        "Empty/Weak password policy audit",
        "MFA presence verification"
      ]
    }
  },
  {
    id: "js-scanner",
    name: "JavaScript File Deep Scanner",
    category: "Scanning & Attack",
    description: "Parses frontend JS bundles for hardcoded API keys, internal endpoints, and sensitive developer comments.",
    isLatest: true,
    icon: Binary,
    color: "#eab308",
    details: {
      what: "A specialized forensic sub-engine that fetches every script the browser loads and performs entropy and regex-based secret discovery.",
      how: "Extracts all <script> sources, downloads them, and runs custom signatures for AWS keys, Firebase URLs, private IP addresses, and dev secrets.",
      why: "Developers often leave internal API URLs or test keys in client-side code, which is a massive risk for frontend-heavy applications.",
      capabilities: [
        "Cloud credential discovery (AWS, GCP, Azure)",
        "Internal API URL identification",
        "Sensitive comment scanning (TODO, FIXME)",
        "Private IP/Infrastructure leakage detection"
      ]
    }
  },
  {
    id: "api-fuzzer",
    name: "API Contract Fuzzer",
    category: "Scanning & Attack",
    description: "Locates OpenAPI/Swagger specs and automatically fuzzes endpoints with malformed type-mismatch payloads.",
    isLatest: true,
    icon: Database,
    color: "#a855f7",
    details: {
      what: "An automated API stability tester that discovers exposed service contracts (Swagger/OpenAPI) and attempts to 'break' them.",
      how: "Parses path definitions and sends boundary payloads (Unicode, nulls, long strings) to trigger unhandled 500 errors or leaks.",
      why: "APIs often lack robust validation. A single unhandled exception can reveal internal logic or cause total service outages (DoS).",
      capabilities: [
        "Swagger/OpenAPI spec discovery",
        "Automated type-mismatch fuzzing",
        "Boundary & Unicode payload testing",
        "Exception & Stack trace identification"
      ]
    }
  },
  {
    id: "network-penetration",
    name: "Network Layer Penetration",
    category: "Scanning & Attack",
    description: "Deep perimeter audit focusing on DNS rebinding, dangerous port exposure, and UDP vulnerabilities.",
    isLatest: true,
    icon: Network,
    color: "#fbbf24",
    details: {
      what: "A specialized network-level auditor that probes for infrastructure misconfigurations that bypass standard web application firewalls.",
      how: "Combines DNS resolution analysis, raw TCP port scanning for 20+ critical services, and UDP service fingerprinting.",
      why: "Web security often ignores the 'perimeter'. An exposed database or a DNS rebinding flaw can lead to total system compromise.",
      capabilities: [
        "DNS Rebinding detection",
        "Dangerous port auditing (Redis, etcd, DBs)",
        "UDP service exposure probes",
        "Internal IP leakage checking"
      ]
    }
  },
  {
    id: "database-guard",
    name: "Database & Admin Sentinel",
    category: "Scanning & Attack",
    description: "Proactive scanner for unauthenticated databases and exposed management consoles using protocol probing and headless browsers.",
    isLatest: true,
    icon: Database,
    color: "#f43f5e",
    details: {
      what: "A specialized forensic engine that identifies high-risk exposure of data stores and administrative entry points.",
      how: "Combines raw protocol handshakes for MongoDB, Redis, and Elasticsearch with Playwright-driven browser analysis for over 20+ common admin panels.",
      why: "A single exposed database or Jenkins console can bypass all other application-level security, leading to instant catastrophic data loss.",
      capabilities: [
        "Unauthenticated MongoDB/Redis/ES detection",
        "Admin panel discovery (Jenkins, Kibana, Solr)",
        "Zero-trust perimeter verification",
        "Browser-based interactive validation"
      ]
    }
  },
  {
    id: "breach-bot",
    name: "Aggressive Interaction & Breach Bot",
    category: "Scanning & Attack",
    description: "Simulates a persistent attacker using Recursive DFS to click everything and type everything to find hidden logic flaws and database breach vectors.",
    isLatest: true,
    icon: Zap,
    color: "#fb7185",
    details: {
      what: "An AI-enhanced automated penetration testing agent that interacts with the target UI like a human hacker, following multi-step navigation paths (e.g., Portal -> Login -> Register) to find hidden interactive surfaces.",
      how: "Uses a Recursive Depth-First Search (DFS) explorer built on Playwright. It systematically clicks all interactive elements, captures unique UI states via screenshots, and hands off discovered forms to the SQLMap and Commix exploitation engines.",
      why: "Traditional crawlers are blind to modern SPA (React) states that only appear after user interaction. This bot explores the application logic 'depth-first' to find vulnerabilities that require complex multi-click sequences to reach.",
      capabilities: [
        "Recursive DFS Interaction Explorer",
        "Multi-step Click Stream Tracking",
        "Direct SQLMap/Commix Form Hand-off",
        "Interaction-driven Database Breach",
        "Auth-Bypass Simulation logic"
      ]
    }
  },
  {
    id: "console-harvester",
    name: "Console Error Harvester",
    category: "Scanning & Attack",
    description: "Automated forensic auditor that captures sensitive leaks, API keys, and internal URLs from browser-side logs.",
    isLatest: true,
    icon: Terminal,
    color: "#a855f7",
    details: {
      what: "A specialized data extraction engine that targets the 'unmonitored' client-side logs that developers often use for debugging.",
      how: "Uses Playwright to navigate the site and capture every console log and network failure, then runs deep-regex forensics to find secrets.",
      why: "Browser consoles often leak sensitive data like AWS keys, internal paths, and stack traces that are never caught by backend scanners.",
      capabilities: [
        "API Key & Token extraction",
        "Browser-side stack trace identification",
        "Failed request path reconnaissance",
        "Lazy-loaded component auditing"
      ]
    }
  },
  {
    id: "exposed-resource-scanner",
    name: "Exposed Resource Scanner",
    category: "Scanning & Attack",
    description: "Rapidly probes for high-value configuration files, SQL backups, and exposed git repositories.",
    isLatest: true,
    icon: FileCode2,
    color: "#0284c7",
    details: {
      what: "A targeted file discovery engine that bypasses traditional crawling to directly test for known dangerous paths.",
      how: "Executes ultra-fast HTTP requests looking for 30+ critical files (like .env or backup.sql) and uses regex to validate their contents.",
      why: "Developers frequently leave database backups, local environment files, or open `.git` folders on production servers, enabling instant, full compromise.",
      capabilities: [
        "`.env` and configuration file discovery",
        "Source code & `.git` repository exposure",
        "Database backup dumping (`.sql`, `.sqlite`)",
        "Automated secret redaction"
      ]
    }
  },
  {
    id: "visual-bot",
    name: "Visual Intelligence Bot",
    category: "Recon & Intel",
    description: "AI-powered browser bot that captures screenshots and performs security UX analysis for dark patterns.",
    isLatest: true,
    icon: Eye,
    color: "#6366f1",
    details: {
      what: "An advanced reconnaissance agent that 'sees' the website like a human, using headless browsers to analyze UI composition.",
      how: "Uses Playwright to capture multi-device viewports and LLMs to audit the site for psychological manipulation (Dark Patterns) and trustworthiness.",
      why: "Traditional scanners are blind to visual deception. This bot detects phishing-style trust indicators and manipulative UX that scanners miss.",
      capabilities: [
        "Multi-device screenshot capture",
        "Dark Pattern & UX deception audit",
        "AI site purpose recognition",
        "Visual trust-factor evaluation"
      ]
    }
  },
  {
    id: "osv-scanner",
    name: "OSV-Scanner",
    category: "Code & Performance",
    description: "Google's deep dependency vulnerability engine. Scans lockfiles for known CVEs across all major ecosystems.",
    isLatest: true,
    icon: ShieldCheck,
    color: "#6366f1",
    details: {
      what: "An industrial-grade dependency auditor that connects your lockfiles (package.json, requirements.txt, etc.) to the Open Source Vulnerability (OSV) database.",
      how: "Uses the OSV-Scanner binary to perform high-precision matching of dependency versions against millions of known security advisories.",
      why: "90% of modern breaches start with a vulnerable third-party library. This engine ensures your supply chain is clean.",
      capabilities: [
        "Language-agnostic CVE detection",
        "Transitive dependency analysis",
        "Direct link to exploit proof-of-concepts",
        "High-fidelity version matching"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "eslint-security",
    name: "ESLint Security Specialist",
    category: "Code & Performance",
    description: "Deep logic analysis for JavaScript and TypeScript to catch ReDoS, unsafe imports, and insecure coding patterns.",
    isLatest: true,
    icon: Terminal,
    color: "#3b82f6",
    details: {
      what: "A specialized Linter-based engine that enforces strict security rules for modern web applications.",
      how: "Parses your JS/TS code and applies the 'eslint-plugin-security' ruleset to find unsafe patterns that typical compilers ignore.",
      why: "JavaScript is the largest attack surface in modern apps. This catches vulnerabilities like ReDoS before they are deployed.",
      capabilities: [
        "Unsafe Regex detection",
        "Object injection prevention",
        "Internal API leakage analysis",
        "Node.js specific security checks"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "auth-logic-checker",
    name: "Auth Logic & Permission Checker",
    category: "Code & Performance",
    description: "Uses AST analysis to identify API routes and functions that handle sensitive data without authentication.",
    isLatest: true,
    icon: Shield,
    color: "#8b5cf6",
    details: {
      what: "A custom-built logic auditor that analyzes the 'meaning' of your code to find missing security gates.",
      how: "Uses Abstract Syntax Tree (AST) parsing to find functions named 'admin', 'delete', or 'update' and flags them if no auth middleware is detected.",
      why: "Broken Access Control is the #1 vulnerability in the OWASP Top 10. This engine finds 'naked' endpoints before attackers do.",
      capabilities: [
        "Missing middleware detection",
        "Sensitive function identification",
        "Auth policy gap analysis",
        "Multi-language AST support"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "crypto-auditor",
    name: "Cryptography Auditor",
    category: "Code & Performance",
    description: "Audits source code for weak hashing (MD5/SHA1), insecure encryption modes (ECB), and poor randomness.",
    isLatest: true,
    icon: Database,
    color: "#ec4899",
    details: {
      what: "A specialized auditor that focuses on the 'security math' of your application.",
      how: "Scans for the use of broken cryptographic algorithms and insecure configuration of modern encryption libraries (like AES-ECB).",
      why: "Even strong encryption can be bypassed if configured incorrectly. This ensures your data stays truly private.",
      capabilities: [
        "Weak hash algorithm detection",
        "Insecure AES mode identification",
        "Pseudo-randomness audit",
        "Hardcoded key discovery"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "input-validation-gap",
    name: "Input Validation Gap Detector",
    category: "Code & Performance",
    description: "Taint analysis engine tracking user-controlled data from sources (requests) to dangerous sinks (SQL/Shell).",
    isLatest: true,
    icon: Target,
    color: "#f43f5e",
    details: {
      what: "A sophisticated data-flow analysis tool that finds paths for Injection attacks (SQLi, Command Injection, XSS).",
      how: "Identifies untrusted sources (like request.args) and tracks the variable through the code to see if it reaches a dangerous function without being sanitized.",
      why: "This is the 'Holy Grail' of SAST—finding the actual flow of an exploit from input to execution.",
      capabilities: [
        "Cross-file Taint Tracking",
        "SQL Injection path identification",
        "Command Injection discovery",
        "Validator/Sanitizer awareness"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "redos-detector",
    name: "ReDoS Denial of Service Detector",
    category: "Code & Performance",
    description: "Identifies regular expressions vulnerable to catastrophic backtracking that can crash your servers.",
    isLatest: true,
    icon: Activity,
    color: "#f59e0b",
    details: {
      what: "An availability-focused engine that audits your application's Regex patterns for performance 'bombs'.",
      how: "Searches for nested quantifiers and overlapping alternations in your regex strings that cause exponential complexity.",
      why: "A single ReDoS-vulnerable regex can allow an attacker to bring down your entire production environment with a single request.",
      capabilities: [
        "Catastrophic backtracking analysis",
        "Nested quantifier detection",
        "Regex performance auditing",
        "DoS vector identification"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "idor-detector",
    name: "IDOR Pattern Detector",
    category: "Code & Performance",
    description: "Identifies Insecure Direct Object Reference patterns where data is fetched without ownership checks.",
    isLatest: true,
    icon: Scan,
    color: "#f43f5e",
    details: {
      what: "A logic-focused scanner that finds missing authorization checks in database access patterns.",
      how: "Analyzes functions that accept IDs from user input and verifies if there is a corresponding 'ownership' or 'permission' check before returning data.",
      why: "IDOR is one of the most common ways attackers exfiltrate user data. This catches it during the development phase.",
      capabilities: [
        "Missing authorization detection",
        "User-to-Object mapping analysis",
        "Python/JS/TS support",
        "Context-aware logic auditing"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "error-handling-audit",
    name: "Error Handling Security Checker",
    category: "Code & Performance",
    description: "Audits code for dangerous try/except blocks, sensitive data logging in errors, and stack trace exposure.",
    isLatest: true,
    icon: ShieldAlert,
    color: "#f59e0b",
    details: {
      what: "A security-focused auditor that focuses on the resilience and data privacy of your application's error paths.",
      how: "Detects 'bare except' clauses that swallow critical errors and identifies instances where passwords or stack traces are logged or returned to the user.",
      why: "Attackers use error messages to map your infrastructure. Swallowed errors hide their tracks. This engine prevents both.",
      capabilities: [
        "Bare except detection",
        "Sensitive log identification",
        "Stack trace leakage audit",
        "Silent failure analysis"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "race-condition-detector",
    name: "Race Condition Detector",
    category: "Code & Performance",
    description: "Identifies TOCTOU (Time Of Check Time Of Use) patterns that allow attackers to bypass security checks via concurrency.",
    isLatest: true,
    icon: Activity,
    color: "#6366f1",
    details: {
      what: "An advanced concurrency auditor that searches for non-atomic operations in sensitive code paths.",
      how: "Scans for 'Check-then-Use' patterns (like checking file existence before opening) where an attacker can swap resources between the check and the use.",
      why: "Race conditions are notoriously difficult to debug and can lead to full system compromise if they occur in auth or file-system logic.",
      capabilities: [
        "TOCTOU pattern identification",
        "File-system race detection",
        "Balance double-spend analysis",
        "Multi-language concurrency audit"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "deserialization-detector",
    name: "Deserialization Detector",
    category: "Code & Performance",
    description: "Finds unsafe deserialization of untrusted data (Pickle, YAML, Java Objects) that can lead to Remote Code Execution.",
    isLatest: true,
    icon: Layers,
    color: "#8b5cf6",
    details: {
      what: "A critical severity scanner that audits how your application reconstructs objects from data streams.",
      how: "Scans for known-dangerous deserialization methods across 7+ languages and performs taint analysis to see if the data comes from user input.",
      why: "Deserialization vulnerabilities are 'instant-win' for attackers, often providing a direct path to full system compromise (RCE).",
      capabilities: [
        "Unsafe Pickle/YAML detection",
        "Java Object Injection audit",
        "PHP Unserialize analysis",
        "Taint-aware risk scoring"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "credential-deep-scanner",
    name: "Hardcoded Credential Deep Scanner",
    category: "Code & Performance",
    description: "Identifies hardcoded API keys, passwords, and private keys, including default or test credentials left in production code.",
    isLatest: true,
    icon: Key,
    color: "#eab308",
    details: {
      what: "A critical severity scanner that deeply audits source code for embedded secrets.",
      how: "Scans for specific service tokens (AWS, OpenAI, GitHub, etc.), generic password assignments, and private keys using advanced regex and context analysis.",
      why: "Hardcoded credentials are a primary vector for supply chain and repository-based attacks. They must be moved to environment variables or secrets managers.",
      capabilities: [
        "Cloud Provider Token detection",
        "Generic Password/Secret discovery",
        "Default Credential audit",
        "Test/Demo Value risk assessment"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "anti-pattern-detector",
    name: "Security Anti-Pattern Detector",
    category: "Code & Performance",
    description: "Finds dangerous logic anti-patterns like timing attacks, predictable tokens, mass assignment, and disabled SSL verification.",
    isLatest: true,
    icon: Bug,
    color: "#f43f5e",
    details: {
      what: "A high-fidelity logic analyzer that targets specific developer mistakes that standard static analysis tools and linters often miss.",
      how: "Scans for known anti-patterns in application logic, such as using `==` for cryptographic token comparisons or directly passing request payloads to model constructors.",
      why: "These logic flaws don't cause compiler errors but represent critical security gaps that attackers actively look for to bypass authentication or manipulate data.",
      capabilities: [
        "Timing attack vulnerability detection",
        "Mass assignment/Over-posting audit",
        "Unsafe cryptographic comparisons",
        "Disabled security control detection"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "api-endpoint-auditor",
    name: "API Endpoint Security Auditor",
    category: "Code & Performance",
    description: "Audits API routes for missing auth controls, absent rate limiting, destructive GET handlers, and validation gaps.",
    isLatest: true,
    icon: ShieldAlert,
    color: "#0ea5e9",
    details: {
      what: "A route-aware scanner that inspects Python/JS/TS endpoint declarations to identify high-risk API security gaps.",
      how: "Parses route definitions and surrounding context to detect exposed internal paths, missing throttling on auth routes, destructive GET patterns, and weak validation usage.",
      why: "API route misconfigurations are a major root cause of data exposure. This engine catches policy and logic mistakes before release.",
      capabilities: [
        "Sensitive data in URL path detection",
        "Unprotected internal endpoint discovery",
        "Auth endpoint rate-limit gap analysis",
        "Missing request validation checks"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "frontend-security-checker",
    name: "Frontend Security Checker",
    category: "Code & Performance",
    description: "Scans React/Vue/Angular/HTML surfaces for XSS sinks, token storage risks, unsafe dynamic execution, and message-origin flaws.",
    isLatest: true,
    icon: ShieldAlert,
    color: "#14b8a6",
    details: {
      what: "A frontend-focused static analyzer that inspects UI code for client-side vulnerabilities often missed by backend-first scans.",
      how: "Detects patterns such as dangerouslySetInnerHTML, innerHTML assignments, eval/new Function, insecure postMessage usage, and sensitive token handling in localStorage.",
      why: "Modern breaches frequently start in the browser layer. This engine closes critical client-side gaps before deployment.",
      capabilities: [
        "XSS sink detection (innerHTML/srcdoc/eval)",
        "Token storage hardening guidance",
        "postMessage origin safety checks",
        "Open redirect and dynamic execution risk detection"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "trust-boundary-checker",
    name: "Backend-Frontend Trust Boundary Checker",
    category: "Code & Performance",
    description: "Finds dangerous backend logic that trusts client-controlled role, identity, pricing, and permission values.",
    isLatest: true,
    icon: Shield,
    color: "#22c55e",
    details: {
      what: "A server-side logic scanner that detects trust-boundary violations where backend authorization or financial logic depends on frontend-provided values.",
      how: "Scans multi-language backend code for request-sourced role, user_id, price, discount, and custom identity-header patterns tied to privilege or billing decisions.",
      why: "Trust-boundary mistakes can directly cause privilege escalation, account takeover paths, and financial fraud. This engine catches these critical flaws early.",
      capabilities: [
        "Role/permission trust misuse detection",
        "Client-side pricing and amount tampering checks",
        "Unsafe identity/header trust detection",
        "Financial rule integrity verification patterns"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "docker-infra-scanner",
    name: "Dockerfile & Infrastructure Security Scanner",
    category: "Code & Performance",
    description: "Audits Dockerfiles, docker-compose, and Kubernetes manifests for dangerous runtime privileges, secret leakage, and network exposure.",
    isLatest: true,
    icon: Box,
    color: "#0ea5e9",
    details: {
      what: "An infrastructure-focused scanner that detects high-impact container and orchestration misconfigurations before deployment.",
      how: "Parses Docker build/runtime directives, compose service settings, and K8s YAML security fields to flag risky defaults and privilege escalations.",
      why: "Infrastructure misconfigurations can bypass app-layer protections and lead to host compromise or full data exposure.",
      capabilities: [
        "Dockerfile hardening checks",
        "Compose privileged/network exposure detection",
        "K8s securityContext policy gap analysis",
        "Secret and dangerous port exposure detection"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "dependency-health-scanner",
    name: "Dependency License & Health Scanner",
    category: "Code & Performance",
    description: "Finds typosquatting and abandoned dependencies in npm/PyPI ecosystems to reduce supply-chain risk.",
    isLatest: true,
    icon: ShieldCheck,
    color: "#a855f7",
    details: {
      what: "A dependency-intelligence scanner that focuses on package trust and maintenance quality, not only known CVEs.",
      how: "Parses package manifests and queries package registries to identify suspicious typo-names and long-unmaintained components.",
      why: "Supply-chain attacks often originate from malicious or stale packages that pass traditional vulnerability checks.",
      capabilities: [
        "Typosquatting package detection",
        "Abandoned package activity analysis",
        "npm and PyPI dependency health auditing",
        "Actionable replacement and hardening guidance"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "logging-security-checker",
    name: "Logging Security Checker",
    category: "Code & Performance",
    description: "Detects sensitive data leaks in backend logs and frontend console output to prevent credential and PII exposure.",
    isLatest: true,
    icon: ShieldCheck,
    color: "#f97316",
    details: {
      what: "A privacy and credential safety scanner that audits logging code paths for passwords, tokens, API keys, and personal data leakage.",
      how: "Inspects logging and print statements across backend/frontend code and flags risky patterns like full request body logging and bearer token output.",
      why: "Logging leaks are a major cause of account takeover and compliance violations. This scanner prevents sensitive data exposure at source.",
      capabilities: [
        "Sensitive credential logging detection",
        "PII and financial data log exposure checks",
        "Authorization header leakage detection",
        "Frontend console secret leak auditing"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "session-management-checker",
    name: "Session Management Checker",
    category: "Code & Performance",
    description: "Audits authentication session handling for weak secrets, missing logout invalidation, and session fixation risks.",
    isLatest: true,
    icon: ShieldAlert,
    color: "#f43f5e",
    details: {
      what: "A session-hardening scanner that detects account-takeover-prone flaws in login/logout and session lifecycle code.",
      how: "Analyzes session secret assignments, logout handlers, and authentication session assignment paths to verify proper invalidation and rotation controls.",
      why: "Weak session management enables persistent unauthorized access even when credentials are otherwise secure.",
      capabilities: [
        "Weak secret key detection",
        "Logout invalidation gap analysis",
        "Session fixation risk detection",
        "Session lifecycle hardening guidance"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "xxe-detector",
    name: "XML & XXE Vulnerability Detector",
    category: "Code & Performance",
    description: "Detects unsafe XML parser usage and missing entity-hardening settings that can lead to XXE attacks.",
    isLatest: true,
    icon: ShieldCheck,
    color: "#6366f1",
    details: {
      what: "A parser-security scanner focused on XML external entity risks across Python, Java, and PHP stacks.",
      how: "Analyzes XML parsing APIs and surrounding parser options to identify missing controls like DTD/entity restrictions and secure parser choices.",
      why: "XXE can expose sensitive files, enable SSRF into internal services, and compromise infrastructure through parser misconfiguration.",
      capabilities: [
        "Unsafe XML parser pattern detection",
        "Missing XXE hardening configuration checks",
        "Cross-language parser risk coverage",
        "Actionable secure parser remediation guidance"
      ]
    },
    tag: "Code Scan Feature"
  },
  {
    id: "webhook-security-checker",
    name: "Webhook & Callback Security Checker",
    category: "Code & Performance",
    description: "Audits webhook/callback implementations for missing signature verification and replay attack protections.",
    isLatest: true,
    icon: ShieldAlert,
    color: "#06b6d4",
    details: {
      what: "A webhook-focused scanner that validates event endpoint trust controls in server-side callback handlers.",
      how: "Finds webhook/callback routes and checks nearby logic for signature verification and replay-resistance signals like nonce/timestamp/idempotency handling.",
      why: "Unverified or replayable webhooks can trigger fraudulent business events such as fake payment confirmations and duplicate state changes.",
      capabilities: [
        "Missing webhook signature verification detection",
        "Replay protection gap analysis",
        "Event-handler trust boundary checks",
        "Actionable callback hardening guidance"
      ]
    },
    tag: "Code Scan Feature"
  }
];
