import re
from pathlib import Path

class DeserializationDetector:
    """
    Finds unsafe deserialization of untrusted data.
    Remote code execution via deserialization is one of
    the most severe vulnerability classes.
    """

    DANGEROUS_PATTERNS = {
        # Python
        r'pickle\.loads\s*\(': (
            "Unsafe Pickle Deserialization",
            "critical",
            "pickle.loads() executes arbitrary Python code during deserialization. If the data comes from a user or network: instant remote code execution.",
            "Never deserialize pickle from untrusted sources. Use JSON instead."
        ),
        r'pickle\.load\s*\(\s*(?!.*open\s*\(["\'])': (
            "Pickle Load from Variable",
            "critical",
            "pickle.load() on data that may be user-controlled. Attacker sends crafted pickle = RCE.",
            "Use JSON. If pickle required: sign and verify HMAC."
        ),
        r'yaml\.load\s*\([^,)]+\)(?!\s*,\s*Loader)': (
            "Unsafe YAML Load",
            "critical",
            "yaml.load() without Loader= executes Python objects embedded in YAML. User-supplied YAML = RCE.",
            "Use yaml.safe_load() always."
        ),
        r'marshal\.loads\s*\(': (
            "Marshal Deserialization",
            "critical",
            "marshal is not secure against malicious data. Only use for trusted Python bytecode.",
            "Never use marshal with external data."
        ),
        # Java
        r'ObjectInputStream\s*\(': (
            "Java Object Deserialization",
            "critical",
            "Java native deserialization. Every major Java framework has had RCE via this (Apache Commons, Spring, etc.).",
            "Use Jackson/Gson with type filtering or implement a SerialKiller filter."
        ),
        # PHP
        r'unserialize\s*\(': (
            "PHP Unserialize",
            "critical",
            "PHP unserialize() with user data leads to object injection, often resulting in RCE, file deletion, or SQL injection.",
            "Use json_decode() instead. Never unserialize user input."
        ),
        # Node.js
        r'node-serialize|serialize-javascript': (
            "Node.js Deserialization",
            "critical",
            "node-serialize and similar libraries execute JavaScript in serialized data via IIFE patterns.",
            "Use JSON.parse() with schema validation."
        ),
    }

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        path = Path(code_path)

        ALL_EXTENSIONS = [
            '.py', '.js', '.ts', '.java',
            '.php', '.rb', '.cs'
        ]

        for ext in ALL_EXTENSIONS:
            for file in path.rglob(f"*{ext}"):
                try:
                    source = file.read_text(errors="replace")
                    lines = source.split('\n')
                    filepath = str(file.relative_to(path))

                    for i, line in enumerate(lines):
                        for pattern, (vuln_type, severity, desc, fix) in self.DANGEROUS_PATTERNS.items():
                            if re.search(pattern, line):
                                # Look backwards for where data comes from (taint-lite)
                                context_start = max(0, i - 10)
                                context = '\n'.join(lines[context_start:i + 2])

                                # Is data from user/network?
                                from_user = re.search(
                                    r'(request\.|req\.|input\(|sys\.stdin|socket\.|recv\(|read\(|POST|GET|param|query|body|payload)',
                                    context, re.IGNORECASE
                                )

                                sev = severity if from_user else "medium"

                                findings.append({
                                    "scan_id": scan_id,
                                    "vuln_type": vuln_type,
                                    "severity": sev,
                                    "file_path": filepath,
                                    "line_number": i + 1,
                                    "evidence": line.strip()[:150],
                                    "description": desc,
                                    "quick_fix": fix,
                                    "attack_worked": bool(from_user),
                                    "owasp_category": "A08:2021 - Software and Data Integrity Failures",
                                    "tool_source": "deserialization_detector",
                                })
                except Exception:
                    continue

        return findings
