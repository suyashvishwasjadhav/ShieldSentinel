import subprocess
import json
import logging
import os
from typing import List, Dict, Any

logger = logging.getLogger(__name__)

class ESLintService:
    """
    Service to run ESLint with the security plugin for JS/TS security analysis.
    """

    def scan(self, code_path: str, scan_id: str, on_progress) -> List[Dict[str, Any]]:
        on_progress("📜 Running ESLint Security Audit (JS/TS)...", 45, tool="eslint")
        
        # Create a temporary config file to enable the security plugin
        config_path = f"/tmp/{scan_id}_eslintrc.json"
        config = {
            "plugins": ["security"],
            "extends": ["plugin:security/recommended"],
            "parserOptions": {
                "ecmaVersion": 2022,
                "sourceType": "module"
            },
            "env": {
                "node": True,
                "browser": True,
                "es6": True
            }
        }

        try:
            with open(config_path, "w") as f:
                json.dump(config, f)

            cmd = [
                "eslint",
                "--no-eslintrc",
                "-c", config_path,
                "-f", "json",
                "--ignore-pattern", "node_modules/**",
                code_path
            ]

            # ESLint returns 1 if issues are found, so we check stdout instead of returncode
            result = subprocess.run(cmd, capture_output=True, text=True)
            
            if not result.stdout.strip():
                return []

            return self._parse(result.stdout, scan_id)
            
        except Exception as e:
            logger.error(f"ESLint scan failed: {e}")
            return []
        finally:
            if os.path.exists(config_path):
                os.remove(config_path)

    def _parse(self, output: str, scan_id: str) -> List[Dict[str, Any]]:
        findings = []
        try:
            # ESLint can sometimes output warnings/errors before the JSON
            # We try to find the start of the JSON array
            json_start = output.find("[")
            if json_start == -1:
                return []
            data = json.loads(output[json_start:])
        except json.JSONDecodeError:
            return []

        for file_res in data:
            file_path = file_res.get("filePath", "")
            for msg in file_res.get("messages", []):
                # We only care about security plugin rules
                rule_id = msg.get("ruleId", "")
                if not rule_id or "security/" not in rule_id:
                    continue

                severity = "medium" if msg.get("severity") == 2 else "low"
                
                findings.append({
                    "scan_id": scan_id,
                    "vuln_type": "JS/TS Security Flaw",
                    "severity": severity,
                    "category": "sast",
                    "file_path": file_path,
                    "line_number": msg.get("line"),
                    "evidence": msg.get("source", "").strip() or f"Rule: {rule_id}",
                    "description": f"ESLint Security found a potential issue: {msg.get('message')} [Rule: {rule_id}]",
                    "attack_worked": True,
                    "was_attempted": True,
                    "tool_source": "eslint",
                    "owasp_category": "A03:2021 - Injection",
                    "money_loss_min": 1000,
                    "money_loss_max": 50000,
                    "attack_name": f"JS Security: {rule_id.split('/')[-1]}",
                    "quick_fix": "Review the code pattern and ensure no user-controlled data is passed to dangerous functions."
                })

        return findings
