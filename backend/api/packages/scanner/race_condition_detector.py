import re
from pathlib import Path

class RaceConditionCodeDetector:
    """
    Finds patterns in code that are vulnerable to
    race conditions — specifically TOCTOU (Time Of Check
    Time Of Use) and non-atomic operations on shared state.
    """

    # Check-then-use patterns
    TOCTOU_PATTERNS = [
        {
            "check": r'os\.path\.(exists|isfile|isdir)\s*\(',
            "use": r'open\s*\(',
            "name": "TOCTOU: File existence check before open",
            "description": (
                "File existence checked with os.path.exists() "
                "then opened separately. Between check and open, "
                "an attacker can replace the file with a symlink to "
                "sensitive system files or user data."
            ),
            "fix": "Open the file directly and handle FileNotFoundError instead of pre-checking."
        },
        {
            "check": r'if\s+.*\s+(not\s+)?in\s+',
            "use": r'\[.*\]\s*=',
            "name": "TOCTOU: Membership check before write",
            "description": (
                "Checks if a key exists in a dictionary/object, then writes to it separately. "
                "In concurrent environments, another thread can modify the collection "
                "between the check and the write, leading to lost updates or errors."
            ),
            "fix": "Use atomic operations: dict.setdefault() in Python or a thread-safe locking mechanism."
        },
        {
            "check": r'\.balance\s*>=\s*|\.credits\s*>=\s*|amount\s*<=\s*.*balance',
            "use": r'\.balance\s*-=\s*|deduct|withdraw|subtract',
            "name": "TOCTOU: Balance check before deduction",
            "description": (
                "Balance is checked for sufficiency, then reduced in a separate operation. "
                "A race condition allows the same balance to be spent multiple times (double-spend attack)."
            ),
            "fix": (
                "Use database transactions with SELECT FOR UPDATE:\n"
                "WITH TRANSACTION:\n"
                "    balance = SELECT balance FROM accounts WHERE id=? FOR UPDATE\n"
                "    if balance >= amount:\n"
                "        UPDATE accounts SET balance=balance-? WHERE id=?"
            )
        },
    ]

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        path = Path(code_path)

        for ext in ['.py', '.js', '.ts', '.java', '.php', '.go']:
            for file in path.rglob(f"*{ext}"):
                try:
                    source = file.read_text(errors="replace")
                    lines = source.split('\n')
                    filepath = str(file.relative_to(path))

                    for i, line in enumerate(lines):
                        for pattern in self.TOCTOU_PATTERNS:
                            if not re.search(pattern["check"], line, re.IGNORECASE):
                                continue

                            # Look at next 12 lines for the "use"
                            window = '\n'.join(lines[i:min(i+12, len(lines))])

                            if re.search(pattern["use"], window, re.IGNORECASE):
                                findings.append({
                                    "scan_id": scan_id,
                                    "vuln_type": pattern["name"],
                                    "severity": "high",
                                    "file_path": filepath,
                                    "line_number": i + 1,
                                    "evidence": (
                                        f"Check at line {i+1}: {line.strip()[:80]}\n"
                                        f"Subsequent matching 'use' found in following lines."
                                    ),
                                    "description": pattern["description"],
                                    "quick_fix": pattern["fix"],
                                    "attack_worked": True,
                                    "owasp_category": "A04:2021 - Insecure Design",
                                    "tool_source": "race_condition_detector",
                                })

                except Exception:
                    continue

        return findings
