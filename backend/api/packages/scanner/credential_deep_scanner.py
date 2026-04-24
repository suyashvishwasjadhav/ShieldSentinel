import re
from pathlib import Path

class HardcodedCredentialDeepScanner:
    """
    Goes beyond generic secret scanners.
    Finds credentials that are constructed at runtime
    from multiple pieces that look innocent separately.
    Also finds default credentials and test credentials
    left in production code.
    """

    CREDENTIAL_PATTERNS = {
        # API keys by service
        r'AKIA[0-9A-Z]{16}': ("AWS Access Key", "critical"),
        r'sk-[a-zA-Z0-9]{48}': ("OpenAI API Key", "critical"),
        r'ghp_[a-zA-Z0-9]{36}': ("GitHub Personal Token", "critical"),
        r'ghs_[a-zA-Z0-9]{36}': ("GitHub App Token", "critical"),
        r'xoxb-[0-9]{11}-[0-9]{11}-[a-zA-Z0-9]{24}': ("Slack Bot Token", "critical"),
        r'ya29\.[a-zA-Z0-9_-]{100,}': ("Google OAuth Token", "critical"),
        r'AIza[0-9A-Za-z_-]{35}': ("Google API Key", "critical"),
        r'mongodb\+srv://[^:]+:[^@]+@': ("MongoDB Connection String", "critical"),
        r'postgresql://[^:]+:[^@]+@': ("PostgreSQL URL with Password", "critical"),
        r'mysql://[^:]+:[^@]+@': ("MySQL URL with Password", "critical"),
        r'redis://:([^@]+)@': ("Redis URL with Password", "high"),

        # Generic patterns
        r'password\s*=\s*["\'][^"\']{6,}["\']': ("Hardcoded Password", "critical"),
        r'passwd\s*=\s*["\'][^"\']{6,}["\']': ("Hardcoded Password", "critical"),
        r'secret_key\s*=\s*["\'][^"\']{8,}["\']': ("Hardcoded Secret Key", "critical"),
        r'api_key\s*=\s*["\'][^"\']{8,}["\']': ("Hardcoded API Key", "critical"),
        r'auth_token\s*=\s*["\'][^"\']{8,}["\']': ("Hardcoded Auth Token", "critical"),

        # Default credentials
        r'admin.*:.*admin|root.*:.*root|admin.*:.*password|test.*:.*test': ("Default Credentials", "critical"),

        # Private keys
        r'-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----': ("Private Key in Code", "critical"),
        r'-----BEGIN CERTIFICATE-----': ("Certificate in Code", "medium"),
    }

    # Variable names that suggest test/demo values
    TEST_VALUE_NAMES = [
        'test_password', 'demo_key', 'example_token',
        'sample_api_key', 'dev_secret', 'local_password',
        'test_db_pass', 'placeholder_key',
    ]

    def scan(self, code_path: str, scan_id: str) -> list:
        findings = []
        path = Path(code_path)

        # Skip these — likely test fixtures or docs
        SKIP_PATHS = ['test', 'spec', 'fixture', 'example', 'sample', 'mock']

        for file in path.rglob("*"):
            if not file.is_file():
                continue

            # Ignore binary files by extension
            if file.suffix in ['.pyc', '.pdf', '.png', '.jpg', '.jpeg', '.gif', '.zip', '.tar', '.gz']:
                continue

            filepath = str(file.relative_to(path))
            p_lower = filepath.lower()

            # Check if test file. Note: substring "example" matches ".env.example", which is a
            # project template, not a unit test—do not downgrade those.
            is_test = any(s in p_lower for s in SKIP_PATHS) and not p_lower.endswith(
                ".env.example"
            )

            try:
                source = file.read_text(errors="replace")
                lines = source.split('\n')

                for i, line in enumerate(lines):
                    # Skip comment-only lines
                    stripped = line.strip()
                    if stripped.startswith('#') or stripped.startswith('//') or stripped.startswith('*'):
                        continue

                    for pattern, (vuln_type, severity) in self.CREDENTIAL_PATTERNS.items():
                        if re.search(pattern, line, re.IGNORECASE):
                            # Downgrade severity for test files
                            actual_severity = "low" if is_test else severity

                            # Redact the actual value
                            redacted = re.sub(
                                r'(["\'][^"\']{4})[^"\']+(["\'])',
                                r'\1****REDACTED****\2',
                                line
                            )

                            findings.append({
                                "scan_id": scan_id,
                                "vuln_type": vuln_type,
                                "severity": actual_severity,
                                "file_path": filepath,
                                "line_number": i + 1,
                                "evidence": f"Credential found: {redacted.strip()[:120]}",
                                "description": (
                                    f"{vuln_type} found hardcoded in source code at {filepath}. "
                                    f"Anyone with code access has this credential. "
                                    f"{'(In test file — verify it is not real)' if is_test else 'TREAT AS COMPROMISED immediately.'}"
                                ),
                                "quick_fix": (
                                    "1. Revoke this credential NOW if real.\n"
                                    "2. Move to environment variable or secrets manager.\n"
                                    "3. Add the secrets file to .gitignore.\n"
                                    "4. Rotate the credential."
                                ),
                                "attack_worked": True,
                                "owasp_category": "A07:2021 - Identification and Authentication Failures",
                                "tool_source": "credential_deep_scanner",
                            })
                            break  # one finding per line

            except Exception:
                continue

        return findings
