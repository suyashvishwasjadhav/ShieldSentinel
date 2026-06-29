import os
import time
import uuid
import subprocess
from datetime import datetime
from pathlib import Path

from workers.celery_app import celery_app
from models.base import SessionLocal
from models.scan import Scan, ScanEvent
from models.ide import IDESession
from core.db_helpers import (
    update_scan, update_scan_status,
    save_findings, calculate_risk_score,
    get_risk_grade,
)
from core.websocket import ws_emit
from core.attack_catalog import resolve_selected_attacks
import logging

logger = logging.getLogger(__name__)


class ScanCancelledException(Exception):
    pass


def _emit(scan_id, msg, pct, db,
          tool=None, et="progress", result=None, severity=None):
    # Check if scan was cancelled to stop the worker loop early
    try:
        db.expire_all()
        scan = db.query(Scan).filter(Scan.id == uuid.UUID(scan_id)).first()
        if scan and (scan.status == "failed" or scan.current_phase == "Cancelled by User" or scan.error_message == "Scan was manually cancelled"):
            raise ScanCancelledException("Scan was manually cancelled")
    except ScanCancelledException:
        raise
    except Exception as e:
        logger.warning(f"Error checking scan cancellation status: {e}")

    ws_emit(scan_id, msg, pct,
            tool=tool, event_type=et, result=result, severity=severity)
    try:
        ev = ScanEvent(
            scan_id=uuid.UUID(scan_id),
            event_type=et,
            message=msg,
            progress_pct=pct,
            tool=tool,
        )
        db.add(ev)
        db.query(Scan).filter(Scan.id == uuid.UUID(scan_id)).update({
            "progress_pct": pct,
            "current_phase": msg
        })
        db.commit()
    except Exception:
        db.rollback()


@celery_app.task(
    bind=True,
    name="workers.tasks.sast.run_sast_scan",
    queue="sast",
    max_retries=1,
)
def run_sast_scan(
    self, scan_id: str, code_path: str, ide_session_id: str = None, selected_attacks=None, scan_mode: str = "complete"
):
    db = SessionLocal()
    all_findings = []
    session = None

    def emit(msg, pct, tool=None, et="progress"):
        _emit(scan_id, msg, pct, db,
              tool=tool, et=et)

    try:
        logger.info(
            f"SAST {scan_id} → {code_path}"
        )
        scan = db.query(Scan).filter(
            Scan.id == uuid.UUID(scan_id)
        ).first()
        resolved_mode, resolved_attacks = resolve_selected_attacks(
            "zip",
            scan_mode or getattr(scan, "scan_mode", "complete"),
            selected_attacks if selected_attacks is not None else getattr(scan, "selected_attacks", None),
        )
        enabled_attacks = set(resolved_attacks)

        def should_run(attack_id: str) -> bool:
            return attack_id in enabled_attacks
        if ide_session_id:
            session = db.query(IDESession).filter(
                IDESession.id == uuid.UUID(ide_session_id)
            ).first()
        if not session:
            session = db.query(IDESession).filter(
                IDESession.scan_id == uuid.UUID(scan_id)
            ).order_by(IDESession.created_at.desc()).first()
        if session:
            session.status = "scanning"
            db.commit()
        scan.started_at = datetime.utcnow()
        update_scan_status(
            scan_id, "running", db,
            "Preparing analysis",
        )
        emit("📦 Preparing code analysis...", 3)
        
        # Cross-container sync: If the code isn't here, pull it from the DB bridge
        if not os.path.exists(code_path) or not os.listdir(code_path):
            from models.scan import ScanArchive
            import zipfile
            
            archive = db.query(ScanArchive).filter(ScanArchive.scan_id == uuid.UUID(scan_id)).first()
            if archive:
                # Extraction Logic (moved from API to prevent 503 timeouts)
                os.makedirs(code_path, exist_ok=True)
                zip_path = os.path.join(code_path, "worker_upload.zip")
                with open(zip_path, "wb") as f:
                    f.write(archive.data)
                
                emit("📂 Extracting ZIP archive...", 5)
                with zipfile.ZipFile(zip_path, "r") as zf:
                    # Basic safety check (limit expansion)
                    total_size = sum(file.file_size for file in zf.infolist())
                    if total_size > 500 * 1024 * 1024: # 500MB limit
                        raise RuntimeError("ZIP expands beyond 500MB safety limit")
                    zf.extractall(code_path)
                
                os.remove(zip_path) # Cleanup
                
                # Detect single top-level directory (e.g. GitHub's project-main/)
                actual_root = str(code_path)
                items = [i for i in os.listdir(code_path) if not i.startswith(".") and i != "__MACOSX"]
                if len(items) == 1:
                    nested = os.path.join(code_path, items[0])
                    if os.path.isdir(nested):
                        actual_root = nested
                
                code_path = actual_root
                if session:
                    session.clone_path = code_path
                db.commit()
                emit("✅ ZIP extracted successfully", 7)
        # Language detection
        emit("📝 Detecting languages...", 8,
             tool="lang_detect")
        from packages.scanner.lang_detect \
            import detect_languages
        languages = detect_languages(code_path)
        lang_str = ", ".join(languages) or "none"
        emit(
            f"📝 Detected languages: {lang_str}", 10,
            tool="lang_detect",
        )

        # Populate IDE session if missing (for ZIP uploads)
        if session and (not session.file_contents or not session.file_tree):
            emit("📁 Indexing source code for IDE...", 12, tool="git")
            from packages.scanner.github_service import GitHubService
            gh_service = GitHubService()
            session.file_tree = gh_service._build_tree(code_path)
            session.file_contents = gh_service._index_files(code_path)
            session.clone_path = code_path
            db.commit()
            emit(f"✅ Indexed {len(session.file_contents)} files", 14, tool="git")

        # Semgrep
        from packages.scanner.semgrep_service \
            import SemgrepService
        if should_run("semgrep"):
            semgrep_f = SemgrepService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="semgrep"
                ),
            )
            all_findings += semgrep_f

        # Gitleaks
        from packages.scanner.gitleaks_service \
            import GitleaksService
        if should_run("gitleaks"):
            gitleaks_f = GitleaksService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="gitleaks"
                ),
            )
            all_findings += gitleaks_f

        # TruffleHog
        from packages.scanner.trufflehog_service \
            import TruffleHogService
        if should_run("trufflehog"):
            truffle_f = TruffleHogService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="trufflehog"
                ),
            )
            all_findings += truffle_f

        # Bandit (Python only)
        if should_run("bandit") and "python" in languages:
            from packages.scanner.bandit_service \
                import BanditService
            bandit_f = BanditService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="bandit"
                ),
            )
            all_findings += bandit_f

        # Trivy
        from packages.scanner.trivy_service \
            import TrivyService
        if should_run("trivy"):
            trivy_f = TrivyService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="trivy"
                ),
            )
            all_findings += trivy_f

        # OSV-Scanner (Google Vulnerability DB)
        if should_run("osv_scanner"):
            try:
                from packages.scanner.osv_scanner_service import OSVScannerService
                osv_f = OSVScannerService().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += osv_f
            except Exception as e:
                logger.error(f"OSV-Scanner task failed: {e}")

        # ESLint Security (JS/TS only)
        if should_run("eslint_security") and ("javascript" in languages or "typescript" in languages):
            try:
                from packages.scanner.eslint_service import ESLintService
                eslint_f = ESLintService().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += eslint_f
            except Exception as e:
                logger.error(f"ESLint task failed: {e}")

        # Custom Auth & Logic Checker
        if should_run("auth_logic_checker"):
            try:
                from packages.scanner.auth_logic_checker import AuthLogicChecker
                auth_f = AuthLogicChecker().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += auth_f
            except Exception as e:
                logger.error(f"AuthLogicChecker task failed: {e}")

        # Cryptography Auditor
        if should_run("crypto_auditor"):
            try:
                from packages.scanner.crypto_auditor import CryptographyAuditor
                crypto_f = CryptographyAuditor().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += crypto_f
            except Exception as e:
                logger.error(f"CryptographyAuditor task failed: {e}")

        # Input Validation & Taint Checker
        if should_run("input_validation"):
            try:
                from packages.scanner.input_validation_checker import InputValidationChecker
                taint_f = InputValidationChecker().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += taint_f
            except Exception as e:
                logger.error(f"InputValidationChecker task failed: {e}")

        # ReDoS Detector
        if should_run("redos_detector"):
            try:
                from packages.scanner.redos_detector import ReDoSDetector
                redos_f = ReDoSDetector().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += redos_f
            except Exception as e:
                logger.error(f"ReDoSDetector task failed: {e}")

        # IDOR Pattern Detector
        try:
            from packages.scanner.idor_detector import IDORPatternDetector
            idor_f = IDORPatternDetector().scan(
                code_path, scan_id
            )
            emit("🔍 Scanning for IDOR vulnerabilities...", 78, tool="idor")
            all_findings += idor_f
            emit(f"✅ IDOR scan complete: {len(idor_f)} found", 80, tool="idor")
        except Exception as e:
            logger.error(f"IDORPatternDetector task failed: {e}")

        # Error Handling Checker
        try:
            from packages.scanner.error_handler_checker import ErrorHandlingChecker
            error_f = ErrorHandlingChecker().scan(
                code_path, scan_id
            )
            emit("🛡️ Auditing error handling patterns...", 81, tool="error_audit")
            all_findings += error_f
        except Exception as e:
            logger.error(f"ErrorHandlingChecker task failed: {e}")

        # Race Condition Detector
        try:
            from packages.scanner.race_condition_detector import RaceConditionCodeDetector
            race_f = RaceConditionCodeDetector().scan(
                code_path, scan_id
            )
            emit("🧵 Auditing concurrency patterns...", 81.5, tool="race_audit")
            all_findings += race_f
        except Exception as e:
            logger.error(f"RaceConditionCodeDetector task failed: {e}")

        # Deserialization Detector
        try:
            from packages.scanner.deserialization_detector import DeserializationDetector
            deser_f = DeserializationDetector().scan(
                code_path, scan_id
            )
            emit("🧩 Analyzing deserialization integrity...", 81.8, tool="deser_audit")
            all_findings += deser_f
        except Exception as e:
            logger.error(f"DeserializationDetector task failed: {e}")

        # Hardcoded Credential Deep Scanner
        try:
            from packages.scanner.credential_deep_scanner import HardcodedCredentialDeepScanner
            cred_f = HardcodedCredentialDeepScanner().scan(
                code_path, scan_id
            )
            emit("🔑 Performing deep credential scanning...", 81.9, tool="cred_audit")
            all_findings += cred_f
        except Exception as e:
            logger.error(f"HardcodedCredentialDeepScanner task failed: {e}")

        # Security Anti-Pattern Detector
        try:
            from packages.scanner.anti_pattern_detector import SecurityAntiPatternDetector
            anti_f = SecurityAntiPatternDetector().scan(
                code_path, scan_id
            )
            emit("🧠 Auditing for security anti-patterns...", 81.95, tool="anti_pattern_audit")
            all_findings += anti_f
        except Exception as e:
            logger.error(f"SecurityAntiPatternDetector task failed: {e}")

        # SQL Syntax Security Checker
        try:
            from packages.scanner.sql_syntax_checker import SQLSyntaxSecurityChecker
            sql_f = SQLSyntaxSecurityChecker().scan(
                code_path, scan_id
            )
            emit("🗃️ Auditing SQL query construction...", 82, tool="sql_syntax_checker")
            all_findings += sql_f
            emit(
                f"✅ SQL syntax audit complete: {len(sql_f)} findings",
                82.3,
                tool="sql_syntax_checker",
            )
        except Exception as e:
            logger.error(f"SQLSyntaxSecurityChecker task failed: {e}")

        # API Endpoint Security Auditor
        try:
            from packages.scanner.endpoint_auditor import APIEndpointSecurityAuditor
            endpoint_f = APIEndpointSecurityAuditor().scan(
                code_path, scan_id
            )
            emit("🛣️ Auditing API endpoint security...", 82.5, tool="endpoint_auditor")
            all_findings += endpoint_f
            emit(
                f"✅ Endpoint audit complete: {len(endpoint_f)} findings",
                82.8,
                tool="endpoint_auditor",
            )
        except Exception as e:
            logger.error(f"APIEndpointSecurityAuditor task failed: {e}")

        # Frontend Security Checker
        try:
            from packages.scanner.frontend_checker import FrontendSecurityChecker
            frontend_f = FrontendSecurityChecker().scan(
                code_path, scan_id
            )
            emit("🖥️ Auditing frontend security patterns...", 83, tool="frontend_checker")
            all_findings += frontend_f
            emit(
                f"✅ Frontend audit complete: {len(frontend_f)} findings",
                83.3,
                tool="frontend_checker",
            )
        except Exception as e:
            logger.error(f"FrontendSecurityChecker task failed: {e}")

        # Backend-Frontend Trust Boundary Checker
        try:
            from packages.scanner.trust_boundary_checker import TrustBoundaryChecker
            trust_f = TrustBoundaryChecker().scan(
                code_path, scan_id
            )
            emit("🧱 Auditing backend trust boundaries...", 83.5, tool="trust_boundary_checker")
            all_findings += trust_f
            emit(
                f"✅ Trust-boundary audit complete: {len(trust_f)} findings",
                83.8,
                tool="trust_boundary_checker",
            )
        except Exception as e:
            logger.error(f"TrustBoundaryChecker task failed: {e}")

        # Docker & Infrastructure Security Scanner
        try:
            from packages.scanner.docker_security_scanner import DockerSecurityScanner
            infra_f = DockerSecurityScanner().scan(
                code_path, scan_id
            )
            emit("🐳 Auditing Docker/K8s infrastructure security...", 84.2, tool="docker_scanner")
            all_findings += infra_f
            emit(
                f"✅ Infrastructure audit complete: {len(infra_f)} findings",
                84.5,
                tool="docker_scanner",
            )
        except Exception as e:
            logger.error(f"DockerSecurityScanner task failed: {e}")

        # Dependency Health Scanner
        try:
            from packages.scanner.dependency_health_scanner import DependencyHealthScanner
            dep_f = DependencyHealthScanner().scan(
                code_path, scan_id
            )
            emit("📦 Auditing dependency health and typosquatting risks...", 84.8, tool="dependency_health")
            all_findings += dep_f
            emit(
                f"✅ Dependency health audit complete: {len(dep_f)} findings",
                85.1,
                tool="dependency_health",
            )
        except Exception as e:
            logger.error(f"DependencyHealthScanner task failed: {e}")

        # Logging Security Checker
        try:
            from packages.scanner.logging_security_checker import LoggingSecurityChecker
            log_f = LoggingSecurityChecker().scan(
                code_path, scan_id
            )
            emit("🧾 Auditing sensitive data in logs...", 85.4, tool="logging_checker")
            all_findings += log_f
            emit(
                f"✅ Logging audit complete: {len(log_f)} findings",
                85.7,
                tool="logging_checker",
            )
        except Exception as e:
            logger.error(f"LoggingSecurityChecker task failed: {e}")

        # Session Management Checker
        try:
            from packages.scanner.session_management_checker import SessionManagementChecker
            sess_f = SessionManagementChecker().scan(
                code_path, scan_id
            )
            emit("🍪 Auditing session management hardening...", 86.0, tool="session_checker")
            all_findings += sess_f
            emit(
                f"✅ Session audit complete: {len(sess_f)} findings",
                86.3,
                tool="session_checker",
            )
        except Exception as e:
            logger.error(f"SessionManagementChecker task failed: {e}")

        # XML/XXE Detector
        try:
            from packages.scanner.xxe_detector import XXEDetector
            xxe_f = XXEDetector().scan(
                code_path, scan_id
            )
            emit("🧬 Auditing XML parsing for XXE risks...", 86.6, tool="xxe_detector")
            all_findings += xxe_f
            emit(
                f"✅ XXE audit complete: {len(xxe_f)} findings",
                86.9,
                tool="xxe_detector",
            )
        except Exception as e:
            logger.error(f"XXEDetector task failed: {e}")

        # Webhook & Callback Security Checker
        try:
            from packages.scanner.webhook_security_checker import WebhookSecurityChecker
            webhook_f = WebhookSecurityChecker().scan(
                code_path, scan_id
            )
            emit("🪝 Auditing webhook/callback security...", 87.2, tool="webhook_checker")
            all_findings += webhook_f
            emit(
                f"✅ Webhook audit complete: {len(webhook_f)} findings",
                87.5,
                tool="webhook_checker",
            )
        except Exception as e:
            logger.error(f"WebhookSecurityChecker task failed: {e}")

        # Score + save
        emit("📊 Calculating risk score...", 91)
        score, breakdown = calculate_risk_score(all_findings)
        grade = get_risk_grade(score)

        total_v = len([
            f for f in all_findings
            if f.get("attack_worked")
        ])
        if session:
            _build_ide_annotations(
                session,
                all_findings,
                session.file_contents or {},
                db,
            )

            file_scores = _calculate_file_scores(
                all_findings,
                list((session.file_contents or {}).keys()),
            )
            session.status = "ready"
            session.security_score = score
            session.file_scores = file_scores
            session.total_findings = total_v
            session.languages_detected = languages
            db.commit()
        emit(
            f"💾 Saving {len(all_findings)} results...",
            88,
        )
        save_findings(scan_id, all_findings, db)

        # AI fixes (Disabled: now user-triggered)
        # emit("🤖 Queuing AI fixes...", 93, tool="ai")
        # from workers.tasks.ai_tasks \
        #     import generate_ai_fixes
        # generate_ai_fixes.apply_async(
        #     args=[scan_id], queue="ai", countdown=3
        # )

        # Finalize
        start_t = (
            scan.started_at or datetime.utcnow()
        )
        dur = int(
            (datetime.utcnow() -
             start_t).total_seconds()
        )
        update_scan(
            scan_id, db,
            status="complete",
            risk_score=score,
            risk_grade=grade,
            risk_breakdown=breakdown,
            progress_pct=100,
            current_phase="Complete",
            completed_at=datetime.utcnow(),
            duration_seconds=dur,
        )
        emit(
            f"✅ Analysis complete! "
            f"Score: {score}/100 ({grade}) | "
            f"{total_v} vulnerabilities",
            100, et="complete",
        )

    except Exception as e:
        logger.error(
            f"SAST {scan_id} failed: {e}",
            exc_info=True,
        )
        try:
            update_scan(
                scan_id, db,
                status="failed",
                error_message=str(e)[:500],
            )
        except Exception:
            pass
        ws_emit(
            scan_id,
            f"❌ Analysis failed: {str(e)[:100]}",
            0, event_type="error",
        )
    finally:
        db.close()


@celery_app.task(
    bind=True,
    name="workers.tasks.sast.run_github_scan",
    queue="sast",
    max_retries=1,
)
def run_github_scan(
    self,
    scan_id: str,
    ide_session_id: str,
    repo_url: str,
    selected_attacks=None,
    scan_mode: str = "complete",
):
    db = SessionLocal()
    all_findings = []

    def emit(msg, pct, tool=None, et="progress"):
        _emit(scan_id, msg, pct, db,
              tool=tool, et=et)

    try:
        scan = db.query(Scan).filter(
            Scan.id == uuid.UUID(scan_id)
        ).first()
        resolved_mode, resolved_attacks = resolve_selected_attacks(
            "github",
            scan_mode or getattr(scan, "scan_mode", "complete"),
            selected_attacks if selected_attacks is not None else getattr(scan, "selected_attacks", None),
        )
        enabled_attacks = set(resolved_attacks)

        def should_run(attack_id: str) -> bool:
            return attack_id in enabled_attacks
        session = db.query(IDESession).filter(
            IDESession.id ==
            uuid.UUID(ide_session_id)
        ).first()

        scan.started_at = datetime.utcnow()
        update_scan_status(
            scan_id, "running", db,
            "Cloning repository",
        )

        # Clone repo
        emit("📥 Cloning repository...", 5,
             tool="git")
        from packages.scanner.github_service \
            import GitHubService
        gh = GitHubService()
        clone_result = gh.clone_repo(
            repo_url, ide_session_id
        )
        code_path = clone_result["clone_path"]

        if session:
            session.clone_path = code_path
            session.file_tree  = \
                clone_result["file_tree"]
            session.file_contents = \
                clone_result["file_contents"]
            session.status = "scanning"
            db.commit()

        emit(
            f"✅ Cloned — "
            f"{len(clone_result['file_contents'])}"
            f" files indexed",
            15, tool="git",
        )

        # Run full SAST on cloned code
        emit("🔍 Running SAST analysis...",
             16, tool="semgrep")

        from packages.scanner.semgrep_service \
            import SemgrepService
        from packages.scanner.gitleaks_service \
            import GitleaksService
        from packages.scanner.trufflehog_service \
            import TruffleHogService
        from packages.scanner.trivy_service \
            import TrivyService
        from packages.scanner.bandit_service \
            import BanditService
        from packages.scanner.lang_detect \
            import detect_languages

        languages = detect_languages(code_path)

        if should_run("semgrep"):
            semgrep_f = SemgrepService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="semgrep"
                ),
            )
            all_findings += semgrep_f

        if should_run("gitleaks"):
            gitleaks_f = GitleaksService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="gitleaks"
                ),
            )
            all_findings += gitleaks_f

        if should_run("trufflehog"):
            truffle_f = TruffleHogService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="trufflehog"
                ),
            )
            all_findings += truffle_f

        if should_run("bandit") and "python" in languages:
            bandit_f = BanditService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="bandit"
                ),
            )
            all_findings += bandit_f

        if should_run("trivy"):
            trivy_f = TrivyService().scan(
                code_path, scan_id,
                lambda m, p, **kw: emit(
                    m, p, tool="trivy"
                ),
            )
            all_findings += trivy_f

        # OSV-Scanner
        if should_run("osv_scanner"):
            try:
                from packages.scanner.osv_scanner_service import OSVScannerService
                osv_f = OSVScannerService().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += osv_f
            except Exception as e:
                logger.error(f"OSV-Scanner GitHub task failed: {e}")

        # ESLint Security
        if should_run("eslint_security") and ("javascript" in languages or "typescript" in languages):
            try:
                from packages.scanner.eslint_service import ESLintService
                eslint_f = ESLintService().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += eslint_f
            except Exception as e:
                logger.error(f"ESLint GitHub task failed: {e}")

        # Custom Auth & Logic Checker
        if should_run("auth_logic_checker"):
            try:
                from packages.scanner.auth_logic_checker import AuthLogicChecker
                auth_f = AuthLogicChecker().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += auth_f
            except Exception as e:
                logger.error(f"AuthLogicChecker GitHub task failed: {e}")

        # Cryptography Auditor
        if should_run("crypto_auditor"):
            try:
                from packages.scanner.crypto_auditor import CryptographyAuditor
                crypto_f = CryptographyAuditor().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += crypto_f
            except Exception as e:
                logger.error(f"CryptographyAuditor GitHub task failed: {e}")

        # Input Validation & Taint Checker
        if should_run("input_validation"):
            try:
                from packages.scanner.input_validation_checker import InputValidationChecker
                taint_f = InputValidationChecker().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += taint_f
            except Exception as e:
                logger.error(f"InputValidationChecker GitHub task failed: {e}")

        # ReDoS Detector
        if should_run("redos_detector"):
            try:
                from packages.scanner.redos_detector import ReDoSDetector
                redos_f = ReDoSDetector().scan(
                    code_path, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw)
                )
                all_findings += redos_f
            except Exception as e:
                logger.error(f"ReDoSDetector GitHub task failed: {e}")

        # IDOR Pattern Detector
        try:
            from packages.scanner.idor_detector import IDORPatternDetector
            idor_f = IDORPatternDetector().scan(
                code_path, scan_id
            )
            emit("🔍 Scanning for IDOR vulnerabilities...", 70, tool="idor")
            all_findings += idor_f
            emit(f"✅ IDOR scan complete: {len(idor_f)} found", 72, tool="idor")
        except Exception as e:
            logger.error(f"IDORPatternDetector GitHub task failed: {e}")

        # Error Handling Checker
        try:
            from packages.scanner.error_handler_checker import ErrorHandlingChecker
            error_f = ErrorHandlingChecker().scan(
                code_path, scan_id
            )
            emit("🛡️ Auditing error handling patterns...", 73, tool="error_audit")
            all_findings += error_f
        except Exception as e:
            logger.error(f"ErrorHandlingChecker GitHub task failed: {e}")

        # Race Condition Detector
        try:
            from packages.scanner.race_condition_detector import RaceConditionCodeDetector
            race_f = RaceConditionCodeDetector().scan(
                code_path, scan_id
            )
            emit("🧵 Auditing concurrency patterns...", 73.5, tool="race_audit")
            all_findings += race_f
        except Exception as e:
            logger.error(f"RaceConditionCodeDetector GitHub task failed: {e}")

        # Deserialization Detector
        try:
            from packages.scanner.deserialization_detector import DeserializationDetector
            deser_f = DeserializationDetector().scan(
                code_path, scan_id
            )
            emit("🧩 Analyzing deserialization integrity...", 73.8, tool="deser_audit")
            all_findings += deser_f
        except Exception as e:
            logger.error(f"DeserializationDetector GitHub task failed: {e}")

        # Hardcoded Credential Deep Scanner
        try:
            from packages.scanner.credential_deep_scanner import HardcodedCredentialDeepScanner
            cred_f = HardcodedCredentialDeepScanner().scan(
                code_path, scan_id
            )
            emit("🔑 Performing deep credential scanning...", 73.9, tool="cred_audit")
            all_findings += cred_f
        except Exception as e:
            logger.error(f"HardcodedCredentialDeepScanner GitHub task failed: {e}")

        # Security Anti-Pattern Detector
        try:
            from packages.scanner.anti_pattern_detector import SecurityAntiPatternDetector
            anti_f = SecurityAntiPatternDetector().scan(
                code_path, scan_id
            )
            emit("🧠 Auditing for security anti-patterns...", 73.95, tool="anti_pattern_audit")
            all_findings += anti_f
        except Exception as e:
            logger.error(f"SecurityAntiPatternDetector GitHub task failed: {e}")

        # SQL Syntax Security Checker
        try:
            from packages.scanner.sql_syntax_checker import SQLSyntaxSecurityChecker
            sql_f = SQLSyntaxSecurityChecker().scan(
                code_path, scan_id
            )
            emit("🗃️ Auditing SQL query construction...", 74, tool="sql_syntax_checker")
            all_findings += sql_f
            emit(
                f"✅ SQL syntax audit complete: {len(sql_f)} findings",
                74.2,
                tool="sql_syntax_checker",
            )
        except Exception as e:
            logger.error(f"SQLSyntaxSecurityChecker GitHub task failed: {e}")

        # API Endpoint Security Auditor
        try:
            from packages.scanner.endpoint_auditor import APIEndpointSecurityAuditor
            endpoint_f = APIEndpointSecurityAuditor().scan(
                code_path, scan_id
            )
            emit("🛣️ Auditing API endpoint security...", 74.4, tool="endpoint_auditor")
            all_findings += endpoint_f
            emit(
                f"✅ Endpoint audit complete: {len(endpoint_f)} findings",
                74.8,
                tool="endpoint_auditor",
            )
        except Exception as e:
            logger.error(f"APIEndpointSecurityAuditor GitHub task failed: {e}")

        # Frontend Security Checker
        try:
            from packages.scanner.frontend_checker import FrontendSecurityChecker
            frontend_f = FrontendSecurityChecker().scan(
                code_path, scan_id
            )
            emit("🖥️ Auditing frontend security patterns...", 75, tool="frontend_checker")
            all_findings += frontend_f
            emit(
                f"✅ Frontend audit complete: {len(frontend_f)} findings",
                75.3,
                tool="frontend_checker",
            )
        except Exception as e:
            logger.error(f"FrontendSecurityChecker GitHub task failed: {e}")

        # Backend-Frontend Trust Boundary Checker
        try:
            from packages.scanner.trust_boundary_checker import TrustBoundaryChecker
            trust_f = TrustBoundaryChecker().scan(
                code_path, scan_id
            )
            emit("🧱 Auditing backend trust boundaries...", 75.6, tool="trust_boundary_checker")
            all_findings += trust_f
            emit(
                f"✅ Trust-boundary audit complete: {len(trust_f)} findings",
                75.9,
                tool="trust_boundary_checker",
            )
        except Exception as e:
            logger.error(f"TrustBoundaryChecker GitHub task failed: {e}")

        # Docker & Infrastructure Security Scanner
        try:
            from packages.scanner.docker_security_scanner import DockerSecurityScanner
            infra_f = DockerSecurityScanner().scan(
                code_path, scan_id
            )
            emit("🐳 Auditing Docker/K8s infrastructure security...", 76.2, tool="docker_scanner")
            all_findings += infra_f
            emit(
                f"✅ Infrastructure audit complete: {len(infra_f)} findings",
                76.6,
                tool="docker_scanner",
            )
        except Exception as e:
            logger.error(f"DockerSecurityScanner GitHub task failed: {e}")

        # Dependency Health Scanner
        try:
            from packages.scanner.dependency_health_scanner import DependencyHealthScanner
            dep_f = DependencyHealthScanner().scan(
                code_path, scan_id
            )
            emit("📦 Auditing dependency health and typosquatting risks...", 76.8, tool="dependency_health")
            all_findings += dep_f
            emit(
                f"✅ Dependency health audit complete: {len(dep_f)} findings",
                77.1,
                tool="dependency_health",
            )
        except Exception as e:
            logger.error(f"DependencyHealthScanner GitHub task failed: {e}")

        # Logging Security Checker
        try:
            from packages.scanner.logging_security_checker import LoggingSecurityChecker
            log_f = LoggingSecurityChecker().scan(
                code_path, scan_id
            )
            emit("🧾 Auditing sensitive data in logs...", 77.4, tool="logging_checker")
            all_findings += log_f
            emit(
                f"✅ Logging audit complete: {len(log_f)} findings",
                77.7,
                tool="logging_checker",
            )
        except Exception as e:
            logger.error(f"LoggingSecurityChecker GitHub task failed: {e}")

        # Session Management Checker
        try:
            from packages.scanner.session_management_checker import SessionManagementChecker
            sess_f = SessionManagementChecker().scan(
                code_path, scan_id
            )
            emit("🍪 Auditing session management hardening...", 78.0, tool="session_checker")
            all_findings += sess_f
            emit(
                f"✅ Session audit complete: {len(sess_f)} findings",
                78.3,
                tool="session_checker",
            )
        except Exception as e:
            logger.error(f"SessionManagementChecker GitHub task failed: {e}")

        # XML/XXE Detector
        try:
            from packages.scanner.xxe_detector import XXEDetector
            xxe_f = XXEDetector().scan(
                code_path, scan_id
            )
            emit("🧬 Auditing XML parsing for XXE risks...", 78.6, tool="xxe_detector")
            all_findings += xxe_f
            emit(
                f"✅ XXE audit complete: {len(xxe_f)} findings",
                78.9,
                tool="xxe_detector",
            )
        except Exception as e:
            logger.error(f"XXEDetector GitHub task failed: {e}")

        # Webhook & Callback Security Checker
        try:
            from packages.scanner.webhook_security_checker import WebhookSecurityChecker
            webhook_f = WebhookSecurityChecker().scan(
                code_path, scan_id
            )
            emit("🪝 Auditing webhook/callback security...", 79.2, tool="webhook_checker")
            all_findings += webhook_f
            emit(
                f"✅ Webhook audit complete: {len(webhook_f)} findings",
                79.5,
                tool="webhook_checker",
            )
        except Exception as e:
            logger.error(f"WebhookSecurityChecker GitHub task failed: {e}")

        emit("📍 Mapping findings to code lines...",
             83, tool="mapper")

        # Build IDE annotations
        if session:
            _build_ide_annotations(
                session, all_findings,
                clone_result["file_contents"],
                db,
            )

        # Per-file scores
        file_scores = _calculate_file_scores(
            all_findings,
            list(clone_result[
                "file_contents"
            ].keys()),
        )

        score, breakdown = calculate_risk_score(all_findings)
        grade = get_risk_grade(score)

        save_findings(scan_id, all_findings, db)

        if session:
            session.status         = "ready"
            session.security_score = score
            session.file_scores    = file_scores
            session.total_findings = len([
                f for f in all_findings
                if f.get("attack_worked")
            ])
            session.languages_detected = languages
            db.commit()

        # AI fixes (Disabled: now user-triggered)
        # from workers.tasks.ai_tasks \
        #     import generate_ai_fixes
        # generate_ai_fixes.apply_async(
        #     args=[scan_id], queue="ai", countdown=3
        # )

        start_t = (
            scan.started_at or datetime.utcnow()
        )
        dur = int(
            (datetime.utcnow() -
             start_t).total_seconds()
        )
        update_scan(
            scan_id, db,
            status="complete",
            risk_score=score,
            risk_grade=grade,
            risk_breakdown=breakdown,
            progress_pct=100,
            completed_at=datetime.utcnow(),
            duration_seconds=dur,
        )
        emit(
            f"✅ GitHub scan complete! "
            f"Score: {score}/100",
            100, et="complete",
        )

    except ScanCancelledException:
        logger.info(f"SAST task {scan_id} stopped cleanly due to user cancellation.")
        return
    except Exception as e:
        logger.error(
            f"GitHub scan {scan_id} failed: {e}",
            exc_info=True,
        )
        try:
            update_scan(
                scan_id, db,
                status="failed",
                error_message=str(e)[:500],
            )
            if session:
                session.status = "error"
                session.error_message = str(e)[:200]
                db.commit()
        except Exception:
            pass
        ws_emit(
            scan_id,
            f"❌ Failed: {str(e)[:100]}",
            0, event_type="error",
        )
    finally:
        db.close()


def _build_ide_annotations(
    session, findings, file_contents, db
):
    from models.ide import IDEAnnotation

    for f in findings:
        fp = f.get("file_path")
        ln = f.get("line_number")
        if not fp or not ln:
            continue

        # Fuzzy path match
        actual_path = fp
        if fp not in file_contents:
            matches = [
                k for k in file_contents.keys()
                if fp in k or k.endswith(fp)
            ]
            if matches:
                actual_path = matches[0]
            else:
                continue

        ann_type = (
            "error"
            if f.get("severity") in [
                "critical", "high"
            ]
            else "warning"
        )

        ann = IDEAnnotation(
            session_id=session.id,
            file_path=actual_path,
            line_number=ln,
            annotation_type=ann_type,
            vuln_type=f.get("vuln_type", ""),
            severity=f.get("severity", ""),
            message=(
                f"{f.get('vuln_type', '')}: "
                f"{(f.get('description', ''))[:80]}"
            ),
            quick_fix=f.get("quick_fix", ""),
        )
        db.add(ann)

    try:
        db.commit()
    except Exception:
        db.rollback()


def _calculate_file_scores(
    findings: list, all_files: list
) -> dict:
    scores = {}
    for fp in all_files:
        file_findings = [
            f for f in findings
            if f.get("file_path") == fp and
            f.get("attack_worked")
        ]
        if not file_findings:
            scores[fp] = 100
            continue
        deductions = sum(
            {
                "critical": 30,
                "high":     15,
                "medium":    7,
                "low":       3,
            }.get(f.get("severity", "low"), 1)
            for f in file_findings
        )
        scores[fp] = max(0, 100 - deductions)
    return scores
