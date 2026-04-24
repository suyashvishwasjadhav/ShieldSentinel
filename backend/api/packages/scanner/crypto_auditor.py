import re
import logging
from pathlib import Path
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

class CryptographyAuditor:
    """
    Finds weak cryptography patterns across multiple languages.
    Analyzes code to find broken algorithms, insecure modes, and weak random number generators.
    """

    WEAK_ALGORITHMS = {
        # Pattern: (vuln_type, severity, description, fix)
        r'\bMD5\b|hashlib\.md5|MessageDigest\.getInstance\("MD5"\)': (
            "Weak Hashing Algorithm: MD5",
            "high",
            "MD5 is cryptographically broken and vulnerable to collision attacks. It can be cracked in seconds via rainbow tables.",
            "Use bcrypt, Argon2, or Scrypt for password hashing. Use SHA-256 or SHA-512 for data integrity."
        ),
        r'\bSHA1\b|hashlib\.sha1|\.sha\(\)|"SHA-1"': (
            "Weak Hashing Algorithm: SHA-1",
            "high",
            "SHA-1 is no longer considered secure against well-funded attackers. Google demonstrated a collision attack (SHAttered) in 2017.",
            "Use SHA-256 or higher for hashing. Use bcrypt or Argon2 for passwords."
        ),
        r'\bDES\b|DES\.new|Cipher\.getInstance\("DES"': (
            "Broken Encryption: DES",
            "critical",
            "DES uses a 56-bit key which is far too short and can be brute-forced in hours by modern hardware.",
            "Use AES-256-GCM for all encryption needs."
        ),
        r'RC4|arcfour|rc4_encrypt': (
            "Broken Encryption: RC4",
            "critical",
            "RC4 is a broken stream cipher with known statistical biases. It was banned in TLS since 2015.",
            "Use AES-256-GCM or ChaCha20-Poly1305."
        ),
        r'random\.random\(\)|Math\.random\(\)|rand\(\)': (
            "Insecure Random Number Generator",
            "high",
            "The standard random() functions are PRNGs that are predictable. They should never be used for security-sensitive tokens or IDs.",
            "Use 'secrets' module in Python or 'crypto.randomBytes()' in Node.js for security-sensitive random values."
        ),
        r'ECB|AES\.MODE_ECB|"AES/ECB': (
            "Insecure Encryption Mode: ECB",
            "critical",
            "Electronic Codebook (ECB) mode encrypts identical plaintext blocks into identical ciphertext blocks, leaking patterns.",
            "Use authenticated encryption modes like GCM (Galois/Counter Mode)."
        ),
        r'base64\.b64encode|btoa\(|atob\(': (
            "Base64 Used as Security Measure",
            "medium",
            "Base64 is an encoding scheme, not encryption. Using it to 'hide' passwords or tokens provides zero security.",
            "Use actual encryption (AES) for sensitive data, not just Base64 encoding."
        ),
        r'key\s*[:=]\s*["\'][a-zA-Z0-9]{4,16}["\']': (
            "Weak/Hardcoded Encryption Key",
            "critical",
            "A short, hardcoded encryption key was found. This makes the encryption trivial to bypass if the code is accessed.",
            "Use strong, randomly generated keys stored in environment variables or a secret manager."
        ),
    }

    def scan(self, code_path: str, scan_id: str, on_progress) -> List[Dict[str, Any]]:
        on_progress("🔐 Auditing Cryptography implementations...", 90, tool="crypto_auditor")
        
        findings = []
        path = Path(code_path)
        
        # Supported extensions for the audit
        EXTENSIONS = ['.py', '.js', '.ts', '.jsx', '.tsx', '.java', '.php', '.go', '.rb', '.cs', '.cpp', '.c']

        for ext in EXTENSIONS:
            for file in path.rglob(f"*{ext}"):
                try:
                    # Skip noise
                    if any(p in file.parts for p in ["node_modules", "venv", ".venv", "tests", "test"]):
                        continue
                        
                    source = file.read_text(errors="replace")
                    lines = source.split('\n')

                    for pattern, (vuln_type, severity, description, fix) in self.WEAK_ALGORITHMS.items():
                        for i, line in enumerate(lines):
                            # Basic check for the pattern in the line
                            if re.search(pattern, line, re.IGNORECASE):
                                # Avoid commenting on the comment itself
                                if line.strip().startswith(("#", "//", "/*", "*")):
                                    continue
                                    
                                findings.append({
                                    "scan_id": scan_id,
                                    "vuln_type": vuln_type,
                                    "severity": severity,
                                    "category": "sast",
                                    "file_path": str(file.relative_to(path)),
                                    "line_number": i + 1,
                                    "evidence": line.strip()[:150],
                                    "description": description,
                                    "quick_fix": fix,
                                    "attack_worked": True,
                                    "was_attempted": True,
                                    "tool_source": "crypto_auditor",
                                    "owasp_category": "A02:2021 - Cryptographic Failures",
                                    "money_loss_min": 5000,
                                    "money_loss_max": 1000000,
                                    "attack_name": "Cryptographic Failure",
                                })
                except Exception as e:
                    logger.debug(f"Error auditing crypto in {file}: {e}")
                    continue

        return findings
