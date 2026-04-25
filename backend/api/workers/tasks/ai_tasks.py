import uuid
import time
import logging
from workers.celery_app import celery_app
from models.base import SessionLocal
from models.scan import Finding

logger = logging.getLogger(__name__)

@celery_app.task(name="workers.tasks.ai_tasks.generate_scan_ai_fixes", queue="ai")
def generate_scan_ai_fixes(scan_id: str):
    """
    Fan-out task: Queues individual AI fix tasks for every finding in a scan.
    """
    db = SessionLocal()
    try:
        from sqlalchemy import or_
        query = db.query(Finding).filter(
            Finding.scan_id == uuid.UUID(scan_id),
            Finding.attack_worked == True,
            Finding.severity.in_(["critical", "high", "medium"]),
            or_(
                Finding.ai_fix == None,
                Finding.ai_fix["status"].astext == "pending"
            )
        )
        findings = query.all()
        logger.info(f"🚀 Fan-out: Queuing {len(findings)} individual AI fixes for scan {scan_id}")
        
        for f in findings:
            generate_single_finding_fix.apply_async(
                args=[scan_id, str(f.id)],
                queue="ai"
            )
        return {"status": "fan-out_complete", "count": len(findings)}
    finally:
        db.close()

@celery_app.task(
    name="workers.tasks.ai_tasks.generate_single_finding_fix",
    queue="ai",
    max_retries=2,
    default_retry_delay=10
)
def generate_single_finding_fix(scan_id: str, finding_id: str):
    """
    Worker task: Performs actual AI analysis for ONE specific finding.
    """
    db = SessionLocal()
    try:
        from packages.ai.ai_fix_service import AIFixService
        finding = db.query(Finding).filter(Finding.id == uuid.UUID(finding_id)).first()
        if not finding:
            return {"status": "error", "message": "Finding not found"}

        # Prevent double-processing
        if finding.ai_fix and finding.ai_fix.get("status") == "ready":
            return {"status": "skipped", "reason": "already_ready"}

        fix_svc = AIFixService()
        logger.info(f"🧠 Processing AI fix for {finding.vuln_type} ({finding.id})")

        try:
            fix = fix_svc.generate_fix({
                "vuln_type":   finding.vuln_type,
                "severity":    finding.severity,
                "url":         finding.url,
                "file_path":   finding.file_path,
                "line_number": finding.line_number,
                "evidence":    finding.evidence or "",
                "description": finding.description or "",
                "money_loss_min": finding.money_loss_min,
                "money_loss_max": finding.money_loss_max,
            })

            finding.ai_fix = fix
            
            # Metadata sync
            if fix.get("money_loss_min") and not finding.money_loss_min:
                finding.money_loss_min = fix["money_loss_min"]
            if fix.get("money_loss_max") and not finding.money_loss_max:
                finding.money_loss_max = fix["money_loss_max"]
            if fix.get("layman_explanation") and not finding.layman_explanation:
                finding.layman_explanation = fix["layman_explanation"]
            if fix.get("cvss_score") and not finding.cvss_score:
                finding.cvss_score = fix["cvss_score"]

            db.commit()
            logger.info(f"✅ Saved AI fix for {finding.id}")
            return {"status": "completed", "finding_id": finding_id}

        except Exception as e:
            logger.error(f"❌ AI Fix Error: {e}")
            # Fallback
            fallback = fix_svc._fallback_fix({
                "vuln_type": finding.vuln_type,
                "severity": finding.severity,
                "evidence": finding.evidence or ""
            })
            finding.ai_fix = fallback
            db.commit()
            return {"status": "fallback_saved"}

    finally:
        db.close()

# Legacy entry point for compatibility with old code calls
@celery_app.task(name="workers.tasks.ai_tasks.generate_ai_fixes", queue="ai")
def generate_ai_fixes(scan_id: str, finding_id: str = None):
    if finding_id:
        return generate_single_finding_fix(scan_id, finding_id)
    else:
        return generate_scan_ai_fixes(scan_id)
