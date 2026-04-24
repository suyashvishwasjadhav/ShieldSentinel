import re
from pathlib import Path


class DockerSecurityScanner:
    """
    Scans Dockerfile/compose/Kubernetes manifests for common
    high-impact infrastructure misconfigurations.
    """

    DOCKERFILE_PATTERNS = (
        ("Dockerfile*",),
        ("*.dockerfile",),
    )

    DOCKER_CHECKS = [
        (
            r"^FROM.*:latest",
            "Using :latest Docker Tag",
            "medium",
            "latest tag is mutable and may introduce unexpected runtime changes.",
            "Pin specific image versions, e.g. FROM node:20.11.0-alpine",
        ),
        (
            r"^USER\s+root|^RUN.*sudo",
            "Running as root",
            "high",
            "Container appears to run with root privileges.",
            "Create a non-root user and switch via USER.",
        ),
        (
            r"ENV.*(PASSWORD|SECRET|API_KEY|TOKEN)",
            "Secret in ENV",
            "critical",
            "Secrets in Dockerfile ENV become visible through image metadata/layers.",
            "Inject secrets at runtime or with secure build secrets.",
        ),
        (
            r"COPY\s+\.\s+",
            "COPY . Copies Everything",
            "medium",
            "COPY . can include sensitive files into image context.",
            "Use a strict .dockerignore and explicit COPY paths.",
        ),
        (
            r"RUN.*(curl|wget).*\|\s*(bash|sh)",
            "Piping to Shell (curl|bash)",
            "critical",
            "Executing downloaded scripts directly can enable supply-chain compromise.",
            "Download, verify checksum/signature, then execute.",
        ),
        (
            r"--privileged",
            "Privileged Container",
            "critical",
            "Privileged execution can break isolation and expand host compromise impact.",
            "Remove privileged mode and use minimal capabilities.",
        ),
        (
            r"EXPOSE\s+(22|3306|5432|6379|27017)\b",
            "Dangerous Port Exposed",
            "high",
            "Sensitive service port is exposed in container metadata.",
            "Only expose required app ports (typically 80/443).",
        ),
    ]

    COMPOSE_CHECKS = [
        (
            r"privileged:\s*true",
            "Privileged Container",
            "critical",
            "Service is running with privileged access.",
            "Remove privileged: true.",
        ),
        (
            r"network_mode:\s*host",
            "Host Network Mode",
            "high",
            "Host networking removes network isolation boundaries.",
            "Use bridge/custom isolated networks.",
        ),
        (
            r"-\s*/var/run/docker\.sock",
            "Docker Socket Mounted",
            "critical",
            "Docker socket mount gives near-root control over the host.",
            "Remove docker.sock mount or isolate via hardened proxy.",
        ),
        (
            r"-\s*/:\s*|volumes:.*-\s*/:",
            "Root Filesystem Mounted",
            "critical",
            "Host root filesystem appears mounted into a container.",
            "Never mount `/` directly into containers.",
        ),
        (
            r"(\d{1,5}):(3306|5432|27017|6379)\b",
            "Database Port Bound to Host",
            "critical",
            "Database port appears mapped to host interface.",
            "Bind to localhost or private network only.",
        ),
    ]

    K8S_CHECKS = [
        (
            r"allowPrivilegeEscalation:\s*true",
            "K8s Privilege Escalation Allowed",
            "critical",
            "Pod/container allows privilege escalation.",
            "Set allowPrivilegeEscalation: false.",
        ),
        (
            r"hostNetwork:\s*true",
            "K8s Host Network",
            "high",
            "Pod shares host network namespace.",
            "Avoid hostNetwork unless explicitly required.",
        ),
        (
            r"runAsUser:\s*0\b",
            "K8s Running as Root (UID 0)",
            "high",
            "Container runs as root UID.",
            "Use non-root UID, e.g. runAsUser: 1000.",
        ),
        (
            r"readOnlyRootFilesystem:\s*false",
            "K8s Writable Root Filesystem",
            "medium",
            "Writable root filesystem increases tampering risk.",
            "Set readOnlyRootFilesystem: true where feasible.",
        ),
        (
            r"securityContext:\s*\{\}|securityContext:\s*$",
            "K8s Empty Security Context",
            "medium",
            "Security context appears absent or empty.",
            "Define explicit pod/container securityContext restrictions.",
        ),
    ]

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        root = Path(code_path)
        if not root.exists():
            return findings

        docker_files = []
        for pattern_group in self.DOCKERFILE_PATTERNS:
            for pattern in pattern_group:
                docker_files.extend(root.rglob(pattern))

        for file in docker_files:
            if not file.is_file():
                continue
            try:
                source = file.read_text(errors="replace")
            except Exception:
                continue
            findings.extend(
                self._scan_lines(
                    source=source,
                    filepath=str(file.relative_to(root)),
                    scan_id=scan_id,
                    checks=self.DOCKER_CHECKS,
                    tool_source="docker_scanner",
                )
            )

        for file in root.rglob("docker-compose*.yml"):
            if not file.is_file():
                continue
            try:
                source = file.read_text(errors="replace")
            except Exception:
                continue
            findings.extend(
                self._scan_lines(
                    source=source,
                    filepath=str(file.relative_to(root)),
                    scan_id=scan_id,
                    checks=self.COMPOSE_CHECKS,
                    tool_source="docker_scanner",
                )
            )

        yaml_files = list(root.rglob("*.yml")) + list(root.rglob("*.yaml"))
        for file in yaml_files:
            if not file.is_file():
                continue
            try:
                source = file.read_text(errors="replace")
            except Exception:
                continue
            if "kind:" not in source:
                continue
            findings.extend(
                self._scan_lines(
                    source=source,
                    filepath=str(file.relative_to(root)),
                    scan_id=scan_id,
                    checks=self.K8S_CHECKS,
                    tool_source="k8s_scanner",
                )
            )

        return findings

    def _scan_lines(
        self,
        source: str,
        filepath: str,
        scan_id: str,
        checks: list,
        tool_source: str,
    ) -> list:
        findings = []
        for idx, line in enumerate(source.splitlines()):
            stripped = line.strip()
            if not stripped or stripped.startswith("#"):
                continue

            for pattern, vuln_type, severity, desc, fix in checks:
                if not re.search(pattern, line, re.IGNORECASE):
                    continue
                findings.append(
                    {
                        "scan_id": scan_id,
                        "vuln_type": vuln_type,
                        "severity": severity,
                        "file_path": filepath,
                        "line_number": idx + 1,
                        "evidence": stripped[:180],
                        "description": desc,
                        "quick_fix": fix,
                        "attack_worked": True,
                        "owasp_category": "A05:2021 - Security Misconfiguration",
                        "tool_source": tool_source,
                    }
                )
                break
        return findings
