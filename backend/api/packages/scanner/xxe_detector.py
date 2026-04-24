import re
from pathlib import Path


class XXEDetector:
    """
    Detects unsafe XML parsing patterns that may allow
    XML External Entity (XXE) injection.
    """

    SCAN_EXTENSIONS = {".py", ".java", ".php", ".js", ".rb"}
    SKIP_PATH_HINTS = ("node_modules", "__pycache__", "/dist/", "/build/", "/coverage/")

    UNSAFE_XML_PATTERNS = {
        (
            r"etree\.(parse|fromstring)\s*\("
        ): (
            "Python XML Parsing (XXE Risk)",
            "high",
            "xml.etree usage may be unsafe for untrusted XML without hardened parser controls.",
            "Prefer defusedxml and disable external entity resolution.",
        ),
        (
            r"lxml\.etree\.(parse|fromstring)\s*\("
        ): (
            "lxml Without XXE Protection",
            "high",
            "lxml parsing may resolve external entities if parser options are not restricted.",
            "Use XMLParser(resolve_entities=False, no_network=True).",
        ),
        (
            r"minidom\.(parse|parseString)\s*\("
        ): (
            "minidom XML Parsing (XXE Risk)",
            "high",
            "minidom parsing can be unsafe for attacker-controlled XML payloads.",
            "Use hardened parsers such as defusedxml.minidom.",
        ),
        (
            r"(SAXParser\s*\(\)|xml\.sax\.parse\s*\()"
        ): (
            "SAX Parser (XXE Risk)",
            "high",
            "SAX parser usage may process unsafe entities if not hardened.",
            "Use defusedxml.sax and disable external entities.",
        ),
        (
            r"DocumentBuilderFactory\s*\.\s*newInstance"
        ): (
            "Java DocumentBuilder (XXE Risk)",
            "critical",
            "DocumentBuilderFactory requires explicit secure feature configuration to prevent XXE.",
            "Disable external-general-entities/external-parameter-entities and disallow DOCTYPE.",
        ),
        (
            r"XMLInputFactory\s*\.\s*newInstance"
        ): (
            "Java XMLInputFactory (XXE Risk)",
            "critical",
            "StAX XMLInputFactory may allow unsafe DTD/entity processing without secure properties.",
            "Set SUPPORT_DTD=false and IS_SUPPORTING_EXTERNAL_ENTITIES=false.",
        ),
        (
            r"simplexml_load_(string|file)\s*\("
        ): (
            "PHP SimpleXML (XXE Risk)",
            "critical",
            "SimpleXML parsing may be unsafe if external entities are not disabled.",
            "Disable entity loader behavior and parse with secure flags/config.",
        ),
    }

    SAFE_HINTS = (
        "defusedxml",
        "resolve_entities=False",
        "no_network=True",
        "SUPPORT_DTD",
        "IS_SUPPORTING_EXTERNAL_ENTITIES",
        "disallow-doctype-decl",
        "LIBXML_NONET",
        "libxml_disable_entity_loader",
    )

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        root = Path(code_path)
        if not root.exists():
            return findings

        for file in root.rglob("*"):
            if not file.is_file() or file.suffix.lower() not in self.SCAN_EXTENSIONS:
                continue
            norm = str(file).replace("\\", "/")
            if any(skip in norm for skip in self.SKIP_PATH_HINTS):
                continue

            try:
                source = file.read_text(errors="replace")
            except Exception:
                continue

            lines = source.splitlines()
            filepath = str(file.relative_to(root))

            for i, line in enumerate(lines):
                stripped = line.strip()
                if not stripped or stripped.startswith(("#", "//", "/*", "*", "--")):
                    continue

                context = "\n".join(lines[max(0, i - 2) : min(len(lines), i + 4)])
                context_lower = context.lower()

                for pattern, (vuln_type, severity, desc, fix) in self.UNSAFE_XML_PATTERNS.items():
                    if not re.search(pattern, line):
                        continue

                    # Skip when obvious hardening controls are nearby.
                    if any(hint.lower() in context_lower for hint in self.SAFE_HINTS):
                        continue

                    findings.append(
                        {
                            "scan_id": scan_id,
                            "vuln_type": vuln_type,
                            "severity": severity,
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": stripped[:180],
                            "description": desc,
                            "quick_fix": fix,
                            "attack_worked": True,
                            "owasp_category": "A05:2021 - Security Misconfiguration",
                            "tool_source": "xxe_detector",
                        }
                    )
                    break

        return findings
