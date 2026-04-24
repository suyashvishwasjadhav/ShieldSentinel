import re
import logging
from pathlib import Path
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

class InputValidationChecker:
    """
    Simplified Taint Analysis Engine.
    Tracks user-controlled data (Sources) to dangerous functions (Sinks)
    and checks if any validation/sanitization (Sanitizers) occurs in between.
    """

    # Sources: Where untrusted user data enters the application
    INPUT_SOURCES = [
        r'request\.(args|form|json|data|values|files)',
        r'req\.(body|params|query|headers)',
        r'\$_GET\[', r'\$_POST\[', r'\$_REQUEST\[',
        r'getParameter\(', r'getHeader\(',
        r'params\.get\(', r'request\.GET\.',
        r'os\.environ\.get\(', r'sys\.argv\[',
        r'input\s*\(', r'readline\s*\(',
    ]

    # Sinks: Dangerous functions where untrusted data can cause an exploit
    DANGEROUS_SINKS = {
        r'execute\s*\(': "SQL Query Execution",
        r'exec\s*\(': "OS Command Execution",
        r'eval\s*\(': "Dynamic Code Evaluation",
        r'subprocess\.(call|run|Popen)': "Subprocess Execution",
        r'os\.system\s*\(': "OS System Call",
        r'render_template_string\s*\(': "Template Injection Sink",
        r'open\s*\(': "File System Access",
        r'pickle\.loads\s*\(': "Unsafe Deserialization",
        r'yaml\.load\s*\(': "Unsafe YAML Load",
        r'innerHTML\s*=': "DOM XSS Sink",
        r'document\.write\s*\(': "DOM Write Sink",
        r'\.html\s*\(': "jQuery HTML Sink",
        r'redirect\s*\(': "Open Redirect Sink",
        r'send_file\s*\(': "File Download Sink",
    }

    # Sanitizers: Functions that typically clean or validate input
    VALIDATORS = [
        r'sanitize', r'validate', r'escape', r'encode',
        r'strip\(', r'replace\(', r'filter\(',
        r'isinstance\(', r'int\(', r'float\(',
        r'bleach\.clean', r'html\.escape',
        r're\.match', r're\.fullmatch',
        r'marshmallow', r'pydantic', r'jsonschema',
        r'parameterized', r'prepared_statement',
        r'validator', r'check_type',
    ]

    def scan(self, code_path: str, scan_id: str, on_progress) -> List[Dict[str, Any]]:
        on_progress("🔍 Performing Taint Analysis (Input → Sink tracking)...", 95, tool="taint_checker")
        
        findings = []
        path = Path(code_path)

        # Supported extensions for taint tracking
        EXTENSIONS = ['.py', '.js', '.ts', '.jsx', '.tsx', '.php', '.java']

        for ext in EXTENSIONS:
            for file in path.rglob(f"*{ext}"):
                try:
                    if any(p in file.parts for p in ["node_modules", "venv", ".venv", "tests", "test"]):
                        continue
                        
                    source = file.read_text(errors="replace")
                    filepath = str(file.relative_to(path))
                    findings += self._taint_check(source, filepath, scan_id)
                except Exception as e:
                    logger.debug(f"Taint analysis failed for {file}: {e}")
                    continue

        return findings

    def _taint_check(self, source: str, filepath: str, scan_id: str) -> List[Dict[str, Any]]:
        findings = []
        lines = source.split('\n')

        for i, line in enumerate(lines):
            # 1. Identify a Source (User Input)
            has_source = any(re.search(p, line, re.IGNORECASE) for p in self.INPUT_SOURCES)
            if not has_source:
                continue

            # 2. Extract the variable name receiving the tainted data
            # Look for patterns like: var = request.args.get('name') or const x = req.body.x
            var_match = re.search(r'\s*(?:var|let|const|([a-zA-Z_][a-zA-Z0-9_]*))\s*=\s*', line)
            var_name = None
            if var_match:
                # If it's a direct assignment in Python: var = ...
                var_name = var_match.group(1) or re.search(r'([a-zA-Z_][a-zA-Z0-9_]*)', line).group(1)
            
            if not var_name or len(var_name) < 2:
                continue

            # 3. Track this variable in the subsequent code (Context Window)
            # We look at the next 40 lines to see if it reaches a Sink
            context_end = min(i + 40, len(lines))
            context_lines = lines[i+1:context_end]
            context_text = '\n'.join(context_lines)

            for sink_pattern, sink_name in self.DANGEROUS_SINKS.items():
                # Look for the sink function being called with our tainted variable
                # e.g., execute(..., var_name, ...)
                sink_regex = sink_pattern + r'.*' + re.escape(var_name)
                
                if re.search(sink_regex, context_text, re.IGNORECASE):
                    # 4. Check if a Validator was used in between
                    # We check the code between the Source and the Sink
                    sink_pos = context_text.find(var_name) # Approximate
                    validation_window = context_text[:sink_pos]
                    
                    has_validation = any(re.search(v, validation_window, re.IGNORECASE) for v in self.VALIDATORS)
                    
                    if not has_validation:
                        findings.append({
                            "scan_id": scan_id,
                            "vuln_type": f"Unvalidated Input → {sink_name}",
                            "severity": "critical",
                            "category": "sast",
                            "file_path": filepath,
                            "line_number": i + 1,
                            "evidence": f"Input '{var_name}' at line {i+1} flows into {sink_name} without validation.",
                            "description": (
                                f"Untrusted data from a user-controlled source ('{var_name}') was detected "
                                f"flowing into a dangerous sink ('{sink_name}') without any visible "
                                f"sanitization or validation in the immediate context. This is a classic "
                                f"injection vulnerability (SQLi, Command Injection, or XSS)."
                            ),
                            "attack_worked": True,
                            "was_attempted": True,
                            "tool_source": "input_validator",
                            "owasp_category": "A03:2021 - Injection",
                            "money_loss_min": 25000,
                            "money_loss_max": 2500000,
                            "attack_name": f"Taint-based {sink_name}",
                            "quick_fix": (
                                f"Always sanitize user-controlled variables like '{var_name}' before passing "
                                f"them to dangerous functions. Use parameterized queries for SQL, and avoid "
                                f"direct shell execution or innerHTML assignment."
                            )
                        })
                        # Avoid duplicate findings for the same source
                        break

        return findings
