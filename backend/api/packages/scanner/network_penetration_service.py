import socket
from urllib.parse import urlparse
import logging
import uuid
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

class NetworkLayerService:
    """
    Advanced Network Layer Penetration Engine.
    Detects DNS Rebinding, Dangerous Exposed Ports, and UDP Service Exposure.
    """

    DANGEROUS_PORTS = {
        3306: ("MySQL", "critical", "Database directly exposed to internet"),
        5432: ("PostgreSQL", "critical", "Database directly exposed"),
        27017: ("MongoDB", "critical", "MongoDB — usually no auth by default"),
        6379: ("Redis", "critical", "Redis — no auth by default, full read/write"),
        9200: ("Elasticsearch", "critical", "Elasticsearch — usually no auth"),
        9300: ("Elasticsearch cluster", "high", "Internal cluster port exposed"),
        11211: ("Memcached", "high", "Cache exposed — data leakage"),
        5984: ("CouchDB", "high", "Database admin UI possibly exposed"),
        8086: ("InfluxDB", "high", "Time-series DB exposed"),
        2379: ("etcd", "critical", "Kubernetes config store — total cluster takeover"),
        2181: ("ZooKeeper", "high", "Distributed config exposed"),
        4848: ("GlassFish Admin", "critical", "Java app server admin panel"),
        7001: ("WebLogic", "critical", "Oracle WebLogic — known RCE vulnerabilities"),
        8161: ("ActiveMQ Admin", "high", "Message broker admin exposed"),
        50000: ("DB2", "high", "IBM DB2 database exposed"),
        1521: ("Oracle DB", "critical", "Oracle database exposed"),
        1433: ("MSSQL", "critical", "Microsoft SQL Server exposed"),
        5000: ("Flask dev server", "high", "Development server running in production"),
        8000: ("Django dev server", "high", "Development server in production"),
        4200: ("Angular dev", "medium", "Frontend dev server exposed"),
        3000: ("Node dev server", "medium", "Dev server running in production"),
    }

    UDP_SERVICES = {
        53: "DNS zone transfer possible",
        161: "SNMP — network device info leakage",
        500: "IKE VPN — fingerprinting possible",
        1194: "OpenVPN exposed",
    }

    PRIVATE_IP_RANGES = [
        "10.", "192.168.", "172.16.", "172.17.",
        "172.18.", "172.19.", "172.20.", "172.21.",
        "172.22.", "172.23.", "172.24.", "172.25.",
        "172.26.", "172.27.", "172.28.", "172.29.",
        "172.30.", "172.31.", "127.", "169.254.",
        "::1", "fc00:", "fd"
    ]

    def scan(self, target_url: str, scan_id: str, progress_callback=None) -> List[Dict[str, Any]]:
        findings = []
        domain = urlparse(target_url).netloc.split(":")[0]
        
        if not domain:
            return findings

        # 1. DNS Rebinding Check
        if progress_callback:
            progress_callback("Checking for DNS Rebinding vulnerabilities...", 2)
            
        try:
            all_ips = socket.getaddrinfo(domain, None)
            for info in all_ips:
                ip = info[4][0]
                if any(ip.startswith(p) for p in self.PRIVATE_IP_RANGES):
                    findings.append({
                        "scan_id": uuid.UUID(scan_id),
                        "vuln_type": "DNS Points to Private IP",
                        "severity": "critical",
                        "category": "network",
                        "evidence": f"Domain {domain} resolves to private IP {ip}. DNS rebinding attack possible.",
                        "description": "The domain resolves to an internal network IP address. An attacker can use a browser-based DNS rebinding attack to bypass the Same-Origin Policy and reach internal services.",
                        "url": target_url,
                        "attack_worked": True,
                        "was_attempted": True,
                        "tool_source": "network_penetration",
                        "owasp_category": "A05:2021 - Security Misconfiguration",
                        "attack_name": "DNS Rebinding",
                    })
                    break
        except Exception as e:
            logger.debug(f"DNS lookup failed: {e}")

        # 2. Dangerous Ports Scan
        total_ports = len(self.DANGEROUS_PORTS)
        for i, (port, (service, severity, desc)) in enumerate(self.DANGEROUS_PORTS.items()):
            if progress_callback:
                pct = 2 + int((i / total_ports) * 70)
                progress_callback(f"Scanning port {port} ({service})...", pct)
                
            try:
                sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                sock.settimeout(1.5)
                result = sock.connect_ex((domain, port))
                sock.close()

                if result == 0:  # port is open
                    findings.append({
                        "scan_id": uuid.UUID(scan_id),
                        "vuln_type": f"{service} Port Exposed",
                        "severity": severity,
                        "category": "network",
                        "evidence": f"Port {port} ({service}) is open and accepting connections from the public internet.",
                        "description": desc,
                        "url": f"{domain}:{port}",
                        "attack_worked": True,
                        "was_attempted": True,
                        "tool_source": "network_penetration",
                        "owasp_category": "A05:2021 - Security Misconfiguration",
                        "attack_name": f"{service} Perimeter Exposure",
                    })
            except Exception as e:
                logger.debug(f"Port scan error for {port}: {e}")

        # 3. UDP Service Exposure
        if progress_callback:
            progress_callback("Probing for exposed UDP services...", 85)

        for port, desc in self.UDP_SERVICES.items():
            try:
                sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
                sock.settimeout(1.5)
                # Send a small dummy payload
                sock.sendto(b"\x00" * 8, (domain, port))
                data, _ = sock.recvfrom(1024)
                sock.close()
                if data:
                    findings.append({
                        "scan_id": uuid.UUID(scan_id),
                        "vuln_type": f"UDP Port {port} Exposed",
                        "severity": "high",
                        "category": "network",
                        "evidence": f"UDP port {port} responded to probe: {data[:50].hex()}",
                        "description": desc,
                        "url": f"udp://{domain}:{port}",
                        "attack_worked": True,
                        "was_attempted": True,
                        "tool_source": "network_penetration",
                        "owasp_category": "A05:2021 - Security Misconfiguration",
                        "attack_name": "UDP Service Exposure",
                    })
            except socket.timeout:
                # Most UDP ports won't respond if closed or filtered, timeout is expected
                pass
            except Exception as e:
                logger.debug(f"UDP probe error for {port}: {e}")

        if progress_callback:
            progress_callback("Network Layer penetration tests complete.", 100)
            
        return findings
