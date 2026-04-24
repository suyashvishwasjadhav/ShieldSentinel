import re
import logging
from pathlib import Path
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

class ReDoSDetector:
    """
    Finds Regular Expressions that are vulnerable to Denial of Service (ReDoS).
    Identifies patterns like nested quantifiers (a+)+ that can cause 
    catastrophic backtracking and hang the server.
    """

    # Patterns known to cause catastrophic backtracking in regex engines
    REDOS_PATTERNS = [
        # Nested quantifiers (a+)+ or (a*)*
        (r'\([^)]*[+*]\)[+*]', "Nested quantifier (e.g., (a+)+)"),
        (r'\([^)]*[+*]\)\?', "Optional nested quantifier (e.g., (a+)?)"),
        # Overlapping alternation (a|ab)+
        (r'\([^|)]+\|[^|)]+\)[+*]', "Overlapping alternation (e.g., (a|ab)+)"),
        # Multiple quantifiers in repeated group
        (r'\([^)]*[+*][^)]*[+*][^)]*\)[+*]', "Multiple quantifiers in repeated group"),
        # Greedy .* followed by another .* or similar
        (r'\.\*[^$][^$\n]*\.\*', "Greedy '.*' followed by another '.*'"),
        (r'\.\+[^$][^$\n]*\.\+', "Greedy '.+' followed by another '.+'"),
    ]

    # Patterns to find where regex is being used or compiled
    REGEX_USAGE_PATTERNS = [
        r're\.compile\s*\(\s*["\'](.+?)["\']',
        r're\.(match|search|findall|sub|split)\s*\(\s*["\'](.+?)["\']',
        r'new RegExp\s*\(\s*["\'](.+?)["\']',
        r'RegExp\s*\(\s*["\'](.+?)["\']',
        r'/(.{5,})/[gim]*\s*\.', # JS literal regex /pattern/.test()
    ]

    def scan(self, code_path: str, scan_id: str, on_progress) -> List[Dict[str, Any]]:
        on_progress("⏱️  Checking for Regex Denial of Service (ReDoS) flaws...", 98, tool="redos_detector")
        
        findings = []
        path = Path(code_path)
        
        # Supported extensions
        EXTENSIONS = ['.py', '.js', '.ts', '.jsx', '.tsx', '.java', '.php', '.go']

        for ext in EXTENSIONS:
            for file in path.rglob(f"*{ext}"):
                try:
                    if any(p in file.parts for p in ["node_modules", "venv", ".venv", "tests", "test"]):
                        continue
                        
                    source = file.read_text(errors="replace")
                    lines = source.split('\n')
                    filepath = str(file.relative_to(path))

                    for i, line in enumerate(lines):
                        # Extract regex patterns from the line
                        for usage_pat in self.REGEX_USAGE_PATTERNS:
                            matches = re.findall(usage_pat, line)
                            for match in matches:
                                # handle groups in findall
                                regex_str = match if isinstance(match, str) else match[-1]
                                
                                # Ignore very short regexes to avoid noise
                                if len(regex_str) < 5:
                                    continue

                                # Check for dangerous ReDoS patterns
                                for danger_pat, description in self.REDOS_PATTERNS:
                                    if re.search(danger_pat, regex_str):
                                        findings.append({
                                            "scan_id": scan_id,
                                            "vuln_type": "ReDoS - Regex Denial of Service",
                                            "severity": "high",
                                            "category": "sast",
                                            "file_path": filepath,
                                            "line_number": i + 1,
                                            "evidence": f"Vulnerable Regex: {regex_str[:100]}",
                                            "description": (
                                                f"The regular expression '{regex_str[:60]}...' contains a "
                                                f"'{description}' which is vulnerable to catastrophic backtracking. "
                                                f"An attacker can provide a specially crafted input string that "
                                                f"causes the regex engine to hang, consuming 100% CPU and "
                                                f"potentially crashing the application service."
                                            ),
                                            "attack_worked": True,
                                            "was_attempted": True,
                                            "tool_source": "redos_detector",
                                            "owasp_category": "A05:2021 - Security Misconfiguration",
                                            "money_loss_min": 2000,
                                            "money_loss_max": 200000,
                                            "attack_name": "ReDoS Attack (Denial of Service)",
                                            "quick_fix": (
                                                "1. Simplify the regex to avoid nested quantifiers or overlapping alternations.\n"
                                                "2. Use a regex engine that supports timeouts.\n"
                                                "3. Use atomic groups (if supported) or possessive quantifiers to stop backtracking."
                                            )
                                        })
                                        # Only report one ReDoS issue per line
                                        break
                except Exception as e:
                    logger.debug(f"ReDoS check failed for {file}: {e}")
                    continue

        return findings
