import time
import uuid
import sys
from datetime import datetime

sys.path.insert(0, "/app")
sys.path.insert(0, "/packages")

from workers.celery_app import celery_app
from models.base import SessionLocal
from models.scan import Scan, ScanEvent, AttackSurface
from core.db_helpers import (
    update_scan_status, update_scan,
    save_findings, calculate_risk_score,
    get_risk_grade,
)
from core.websocket import ws_emit
from core.attack_catalog import resolve_selected_attacks
import logging
from urllib.parse import urlparse, urljoin

logger = logging.getLogger(__name__)


class ScanCancelledException(Exception):
    pass


def _emit(scan_id, msg, pct, db,
          tool=None, et="progress",
          target_url=None, result=None, severity=None):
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
            tool=tool, event_type=et,
            target_url=target_url, result=result, severity=severity)
    try:
        ev = ScanEvent(
            scan_id=uuid.UUID(scan_id),
            event_type=et,
            message=msg,
            progress_pct=pct,
            tool=tool,
            target_url=target_url,
            result=result,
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
    name="workers.tasks.dast.run_url_scan",
    queue="dast",
    max_retries=1,
    default_retry_delay=10,
)
def run_url_scan(
    self, scan_id, target_url, intensity, selected_attacks=None, scan_mode="complete",
):
    db = SessionLocal()
    all_findings = []
    discovered_urls = [] # Ensure this exists before any scanner is called

    def emit(msg, pct, tool=None,
             et="progress", result=None, **kw):
        if "event_type" in kw and kw["event_type"]:
            et = kw["event_type"]
        if "tool" in kw and kw["tool"]:
            tool = kw["tool"]
        if "result" in kw and kw["result"]:
            result = kw["result"]
        _emit(scan_id, msg, pct, db,
              tool=tool, et=et,
              target_url=target_url,
              result=result)

    # ── Incremental findings flush ─────────────────────────────
    # Tracks how many findings were already saved so we only INSERT new ones
    _saved_count = [0]

    def flush_findings():
        """Save any findings added since the last flush to DB immediately.
        This lets the frontend fetch real-time severity counts mid-scan."""
        new_start = _saved_count[0]
        new_items = all_findings[new_start:]
        if new_items:
            try:
                save_findings(scan_id, new_items, db)
                _saved_count[0] = len(all_findings)
            except Exception as e:
                logger.warning(f"flush_findings error: {e}")

    try:
        logger.info(
            f"DAST {scan_id} → {target_url} "
            f"[{intensity}]"
        )
        scan = db.query(Scan).filter(
            Scan.id == uuid.UUID(scan_id)
        ).first()
        resolved_mode, resolved_attacks = resolve_selected_attacks(
            "url",
            scan_mode or getattr(scan, "scan_mode", "complete"),
            selected_attacks if selected_attacks is not None else getattr(scan, "selected_attacks", None),
        )
        enabled_attacks = set(resolved_attacks)

        def is_enabled(attack_id):
            return attack_id in enabled_attacks

        scan.started_at = datetime.utcnow()
        update_scan_status(
            scan_id, "running", db, "Initializing"
        )
        emit("🚀 Scan started", 2)

        # 1 ── Tech fingerprint ─────────────────────
        if is_enabled("tech_fingerprint"):
            emit("🌐 Fingerprinting technology...",
                 3, tool="tech_fingerprint", et="phase")
            from packages.scanner.tech_fingerprint \
                import TechFingerprintService
            tech = TechFingerprintService().detect(
                target_url
            )
        else:
            tech = {}
            emit("⏭️ Technology fingerprint skipped by custom selection", 3, tool="tech_fingerprint")
        
        # Save tech stack to DB
        scan.tech_stack = tech
        scan.cdn_detected = tech.get("cdn_detected")
        scan.waf_detected = tech.get("waf_detected")
        scan.waf_name = tech.get("waf_name")
        db.commit()

        # 1.05 ── Visual Intelligence Bot ───────────
        if is_enabled("visual_bot"):
            emit("🤖 Launching Visual Reconnaissance Bot...",
                 4, tool="visual_bot", et="phase")
            try:
                import asyncio
                from packages.scanner.visual_bot_service import VisualBotService
                bot_svc = VisualBotService()

                # Since we are in a sync Celery worker, we run the async bot in a loop
                visual_data = asyncio.run(bot_svc.run_visual_audit(
                    target_url, scan_id,
                    progress_callback=lambda m, p, **kw: emit(m, p, **kw)
                ))

                scan.visual_intelligence = visual_data
                db.commit()
                if visual_data.get("error"):
                    emit(
                        f"⚠️ Visual Bot skipped: {visual_data['error'][:80]}",
                        5,
                        tool="visual_bot",
                    )
                else:
                    emit("✅ Visual analysis complete", 5, tool="visual_bot")
            except Exception as e:
                logger.error(f"Visual Bot integration failed: {e}")
                emit(f"⚠️ Visual Bot skipped: {str(e)[:40]}", 5, tool="visual_bot")
        else:
            emit("⏭️ Visual bot skipped by custom selection", 5, tool="visual_bot")

        tech_list = tech.get("technologies", [])
        stack_str = ", ".join(
            [t["name"] for t in tech_list[:4]]
        ) or "Unknown"
        emit(
            f"✅ Stack detected: {stack_str}",
            6, tool="tech_fingerprint",
        )

        # 1.1 ── CVE Live Lookup ────────────────────
        techs_with_versions = [
            t for t in tech_list if t.get("version")
        ]
        if is_enabled("cve_intel") and techs_with_versions:
            emit(f"🔎 Querying NVD for CVEs...",
                 6, tool="nvd_intel", et="phase")
            try:
                from packages.scanner.cve_intel_service import CveIntelService
                import os
                nvd_api_key = os.getenv("NVD_API_KEY")
                cve_svc = CveIntelService(api_key=nvd_api_key)
                
                for t in techs_with_versions:
                    name = t["name"]
                    version = t["version"]
                    emit(f"🔍 Checking CVEs for {name} {version}...", 6, tool="nvd_intel")
                    
                    cve_findings = cve_svc.get_cves_for_tech(name, version)
                    for find in cve_findings:
                        find["scan_id"] = uuid.UUID(scan_id)
                        all_findings.append(find)
                        
                emit(f"✅ CVE Intel: {len(techs_with_versions)} technologies audited", 7, tool="nvd_intel")
            except Exception as e:
                logger.error(f"CVE lookup failed: {e}")
                emit(f"⚠️ CVE lookup skipped: API access error", 7, tool="nvd_intel")
        
        # 1.2 ── Email Security Intelligence ────────
        if is_enabled("email_security"):
            emit("📧 Checking DNS & Email Security...",
                 6, tool="email_security", et="phase")
            try:
                from packages.scanner.email_security_service import EmailSecurityService
                email_f = EmailSecurityService().scan(target_url, scan_id)
                all_findings += email_f
                flush_findings()
                vuln_email = [f for f in email_f if f.get("attack_worked")]
                emit(
                    f"✅ Email Security: {len(vuln_email)} issues found",
                    7, tool="email_security",
                )
            except Exception as e:
                logger.warning(f"Email security scan failed: {e}")
                emit(
                    f"⚠️ Email security scan skipped: {str(e)[:40]}",
                    7, tool="email_security",
                )
        else:
            emit("⏭️ Email security checks skipped by custom selection", 7, tool="email_security")

        # 1.3 ── CORS Misconfiguration Tester ────────
        if is_enabled("cors_security"):
            emit("🛡️ Testing CORS policy...",
                 7, tool="cors_security", et="phase")
            try:
                from packages.scanner.cors_service import CorsService
                # We'll run an initial check here, and a deeper check after discovery
                cors_svc = CorsService()
                cors_f = cors_svc.scan(target_url)
                for cf in cors_f:
                    cf["scan_id"] = uuid.UUID(scan_id)
                    cf["attack_worked"] = True if cf["severity"] in ["High", "Medium"] else False
                    all_findings.append(cf)

                emit(
                    f"✅ CORS Testing: {len(cors_f)} issue(s) detected",
                    8, tool="cors_security",
                )
            except Exception as e:
                logger.warning(f"CORS security scan failed: {e}")
                emit(
                    f"⚠️ CORS scan skipped: {str(e)[:40]}",
                    8, tool="cors_security",
                )
        else:
            emit("⏭️ CORS testing skipped by custom selection", 8, tool="cors_security")

        # 1.5 ── Subdomain enumeration ──────────────
        if is_enabled("subdomain_enum") and intensity in ["deep", "aggressive"]:
            emit(
                "🌐 Enumerating subdomains...",
                5,
                tool="subdomain_enum",
            )
            try:
                import json as _json
                import os

                import redis as sync_redis

                from packages.scanner.subdomain_service import SubdomainService

                sub_result = SubdomainService().enumerate(
                    target_url,
                    scan_id,
                    lambda m, p, **kw: emit(
                        m,
                        p,
                        tool="subdomain_enum",
                    ),
                    intensity=intensity,
                )
                r = sync_redis.from_url(
                    os.getenv(
                        "REDIS_URL",
                        "redis://redis:6379/0",
                    )
                )
                r.setex(
                    f"subdomains:{scan_id}",
                    3600,
                    _json.dumps(sub_result),
                )
                
                sub_findings = sub_result.get("findings", [])
                if sub_findings:
                    all_findings += sub_findings
                    flush_findings()
                    emit(
                        f"🚨 Subdomain Takeover! {len(sub_findings)} claimable domains found!",
                        7,
                        tool="subdomain_enum",
                        result="vulnerable",
                    )
                else:
                    emit(
                        f"✅ Subdomains: {sub_result['total_found']} live",
                        7,
                        tool="subdomain_enum",
                    )

            except Exception as e:
                emit(
                    f"⚠️ Subdomain enum skipped: {str(e)[:40]}",
                    7,
                    tool="subdomain_enum",
                )

        # 1.6 ── Network Layer Penetration ──────────
        if is_enabled("network_layer"):
            emit("📡 Running Network Layer Penetration...",
                 8, tool="network_penetration", et="phase")
            try:
                from packages.scanner.network_penetration_service import NetworkLayerService
                net_f = NetworkLayerService().scan(
                    target_url, scan_id,
                    lambda m, p: emit(m, 8 + int(p * 0.05), tool="network_penetration")
                )
                all_findings += net_f
                flush_findings()
                emit(
                    f"✅ Network Audit: {len(net_f)} perimeter issues",
                    13, tool="network_penetration",
                )
            except Exception as e:
                logger.warning(f"Network penetration failed: {e}")
                emit(f"⚠️ Network audit skipped: {str(e)[:40]}", 13, tool="network_penetration")
        else:
            emit("⏭️ Network layer probe skipped by custom selection", 13, tool="network_penetration")

        # 1.7 ── Database & Admin Exposure ──────────
        if is_enabled("database_exposure"):
            emit("🗄️ Probing for Database & Admin exposure...",
                 13, tool="database_guard", et="phase")
            try:
                from packages.scanner.database_exposure_service import DatabaseExposureService
                db_exp_f = DatabaseExposureService().scan(
                    target_url, scan_id,
                    lambda m, p: emit(m, 13 + int(p * 0.05), tool="database_guard")
                )
                all_findings += db_exp_f
                flush_findings()
                emit(
                    f"✅ Database/Admin Audit: {len(db_exp_f)} exposure points",
                    18, tool="database_guard",
                )
            except Exception as e:
                logger.warning(f"Database exposure scan failed: {e}")
                emit(f"⚠️ Database audit skipped: {str(e)[:40]}", 18, tool="database_guard")
        else:
            emit("⏭️ Database exposure scan skipped by custom selection", 18, tool="database_guard")

        # 1.8 ── Aggressive Interaction & Breach Bot ──────────
        bot_forms = []
        bot_click_stream = []
        if is_enabled("breach_bot"):
            emit("🤖 Launching Aggressive Interaction & Breach Bot...",
                 18, tool="breach_bot", et="phase")
            try:
                from packages.scanner.breach_bot_service import BreachBotService
                bot = BreachBotService()
                bot_res = bot.scan(
                    target_url, scan_id,
                    lambda m, p: emit(m, 18 + int(p * 0.05), tool="breach_bot")
                )
                bot_f = bot_res.get("findings", [])
                bot_forms = bot_res.get("discovered_forms", [])
                bot_click_stream = bot_res.get("click_stream", [])

                all_findings += bot_f
                flush_findings()

                # Store click stream in visual intelligence
                if not scan.visual_intelligence:
                    scan.visual_intelligence = {}
                scan.visual_intelligence["click_stream"] = bot_click_stream
                db.commit()

                emit(
                    f"✅ Breach Bot: {len(bot_f)} exploits/leaks detected, {len(bot_forms)} hidden forms discovered",
                    23, tool="breach_bot",
                )
            except Exception as e:
                logger.warning(f"Breach Bot failed: {e}")
                emit(f"⚠️ Breach Bot mission aborted: {str(e)[:40]}", 23, tool="breach_bot")
        else:
            emit("⏭️ Breach bot skipped by custom selection", 23, tool="breach_bot")

        # 1.9 ── Forensic Console Harvest ──────────
        if is_enabled("resource_exposure"):
            emit("🔍 Harvesting browser console forensics...",
                 23, tool="console_harvester", et="phase")
            try:
                from packages.scanner.console_harvester_service import ConsoleHarvesterService
                harvester = ConsoleHarvesterService()
                harvester_f = harvester.scan(
                    target_url, scan_id,
                    lambda m, p: emit(m, 23 + int(p * 0.05), tool="console_harvester")
                )
                all_findings += harvester_f
                flush_findings()
                emit(
                    f"✅ Harvester mission complete: {len(harvester_f)} data leaks found",
                    28, tool="console_harvester",
                )
            except Exception as e:
                logger.warning(f"Console harvester failed: {e}")
                emit(f"⚠️ Harvester mission skipped: {str(e)[:40]}", 28, tool="console_harvester")
        else:
            emit("⏭️ Console harvester skipped by custom selection", 28, tool="console_harvester")

        # 1.10 ── Exposed Resource Fuzzing ──────────
        if is_enabled("resource_exposure"):
            emit("📂 Probing for exposed critical files...",
                 28, tool="exposed_resource_scanner", et="phase")
            try:
                from packages.scanner.exposed_resource_service import ExposedResourceService
                resource_scanner = ExposedResourceService()
                resource_f = resource_scanner.scan(
                    target_url, scan_id,
                    lambda m, p: emit(m, 28 + int(p * 0.05), tool="exposed_resource_scanner"),
                    discovered_urls=discovered_urls
                )
                all_findings += resource_f
                flush_findings()
                emit(
                    f"✅ Resource Audit: {len(resource_f)} sensitive files exposed",
                    30, tool="exposed_resource_scanner",
                )
            except Exception as e:
                logger.warning(f"Resource scanner failed: {e}")
                emit(f"⚠️ Resource audit skipped: {str(e)[:40]}", 30, tool="exposed_resource_scanner")
        else:
            emit("⏭️ Exposed resource scan skipped by custom selection", 30, tool="exposed_resource_scanner")

        # 1.15 ── Dependency Confusion Check ────────
        if is_enabled("dependency_confusion"):
            emit("📦 Testing for Dependency Confusion...",
                 30, tool="dependency_confusion", et="phase")
            try:
                from packages.scanner.dependency_confusion_service import DependencyConfusionService
                dep_svc = DependencyConfusionService()
                dep_f = dep_svc.scan(
                    target_url, scan_id, discovered_urls=discovered_urls,
                    progress_callback=lambda m, p: emit(m, 30 + int(p * 0.01), tool="dependency_confusion")
                )
                all_findings += dep_f
                flush_findings()
                emit(f"✅ Dependency Audit: {len(dep_f)} supply chain risks found", 31, tool="dependency_confusion")
            except Exception as e:
                logger.warning(f"Dependency scan failed: {e}")
                emit(f"⚠️ Dependency audit skipped: {str(e)[:40]}", 31, tool="dependency_confusion")
        else:
            emit("⏭️ Dependency confusion checks skipped by custom selection", 31, tool="dependency_confusion")

        # 2 ── Nmap ─────────────────────────────────
        if is_enabled("port_scan"):
            emit("🗺️ Port scanning...",
                 31, tool="nmap", et="phase")
            from packages.scanner.nmap_service \
                import NmapService
            nmap_res = NmapService().scan(
                target_url, scan_id
            )
        else:
            nmap_res = {"open_ports": [], "os_guess": "Unknown", "findings": []}
            emit("⏭️ Port scan skipped by custom selection", 31, tool="nmap")

        # 2.5 ── API Contract Fuzzing ───────────────
        if is_enabled("content_discovery") and intensity in ["standard", "deep", "aggressive"]:
            emit("🧪 Detecting and Fuzzing API Contracts...",
                 10, tool="api_fuzzer", et="phase")
            try:
                from packages.scanner.api_fuzzer import APIContractFuzzer
                fuzzer = APIContractFuzzer(target_url)
                fuzzer_f = fuzzer.scan(scan_id, discovered_urls=discovered_urls)
                all_findings += fuzzer_f
                flush_findings()
                emit(f"✅ API Fuzzing: {len(fuzzer_f)} contract violations found", 12, tool="api_fuzzer")
            except Exception as e:
                logger.warning(f"API fuzzing failed: {e}")
                emit(f"⚠️ API fuzzing skipped: {str(e)[:40]}", 12, tool="api_fuzzer")
        scan.open_ports = nmap_res.get(
            "open_ports", []
        )
        scan.os_guess = nmap_res.get(
            "os_guess", "Unknown"
        )
        db.commit()
        nmap_f = nmap_res.get("findings", [])
        all_findings += nmap_f
        flush_findings()
        emit(
            f"✅ Nmap: "
            f"{len(nmap_res.get('open_ports', []))}"
            f" ports open, "
            f"{len(nmap_f)} issues",
            14, tool="nmap",
        )

        # 3 ── SSL + headers ────────────────────────
        if is_enabled("ssl_tls"):
            emit("🔒 SSL/TLS and header audit...",
                 15, tool="ssl_audit", et="phase")
            from packages.scanner.ssl_service \
                import SSLService
            ssl_f = SSLService().scan(
                target_url, scan_id
            )
            all_findings += ssl_f
            flush_findings()
            vuln_ssl = [f for f in ssl_f
                        if f.get("attack_worked")]
            emit(
                f"✅ SSL/Headers: {len(vuln_ssl)} issues",
                22, tool="ssl_audit",
            )
        else:
            emit("⏭️ SSL/TLS audit skipped by custom selection", 22, tool="ssl_audit")

        # 4 ── Cookies ──────────────────────────────
        if is_enabled("cookie_security"):
            emit("🍪 Cookie security check...",
                 23, tool="cookie_checker")
            from packages.scanner.cookie_checker \
                import CookieChecker
            cookie_f = CookieChecker().check(
                target_url, scan_id
            )
            all_findings += cookie_f
            flush_findings()
            emit(
                f"✅ Cookies: "
                f"{len([f for f in cookie_f if f.get('attack_worked')])}"
                f" issues",
                26, tool="cookie_checker",
            )
        else:
            emit("⏭️ Cookie security check skipped by custom selection", 26, tool="cookie_checker")

        # 5 ── FFUF ─────────────────────────────────
        if is_enabled("content_discovery"):
            emit("📂 Directory discovery (FFUF)...",
                 27, tool="ffuf", et="phase")
            from packages.scanner.ffuf_service \
                import FFUFService
            ffuf_f = FFUFService().scan(
                target_url, scan_id,
                lambda m, p, **kw: emit(m, p, **kw),
            )
            all_findings += ffuf_f
            flush_findings()
            emit(
                f"✅ FFUF: "
                f"{len([f for f in ffuf_f if f.get('attack_worked')])}"
                f" sensitive paths",
                28, tool="ffuf",
            )
        else:
            emit("⏭️ FFUF content discovery skipped by custom selection", 28, tool="ffuf")

        # 5.5 ── Gobuster (second-pass dir busting) ─
        if is_enabled("content_discovery"):
            from packages.scanner.gobuster_service \
                import GobusterService
            gob_f = GobusterService().scan(
                target_url, scan_id,
                lambda m, p, **kw: emit(m, p, **kw),
                intensity=intensity,
            )
            all_findings += gob_f
            flush_findings()
            emit(
                f"✅ Gobuster: "
                f"{len([f for f in gob_f if f.get('attack_worked')])}"
                f" interesting paths",
                30, tool="gobuster",
            )

        # 6 ── ZAP spider ───────────────────────────
        if is_enabled("zap_baseline"):
            emit("🕷️ Starting web crawler...",
                 31, tool="zap_spider", et="phase")
            try:
                from packages.scanner.zap_service \
                    import ZAPService
                zap = ZAPService()
                zap_timeout = {
                    "quick":      120,
                    "standard":   180,
                    "deep":         300,
                    "aggressive":   420,
                }.get(intensity, 180)
                zap.wait_for_zap(timeout=zap_timeout)
                zap.new_session()
                discovered_urls = zap.spider(
                    target_url, scan_id,
                    lambda m, p, **kw: emit(m, p, **kw),
                    intensity=intensity,
                )

                # For modern apps, run AJAX Spider as well
                if intensity in ["standard", "deep", "aggressive"]:
                    ajax_urls = zap.ajax_spider(
                        target_url, scan_id,
                        lambda m, p, **kw: emit(m, p, **kw),
                        intensity=intensity,
                    )
                    # Merge and deduplicate
                    discovered_urls = list(set(discovered_urls) | set(ajax_urls))

                emit(
                    f"✅ Crawled "
                    f"{len(discovered_urls)} URLs",
                    35, tool="zap_spider",
                )

                # 7 ── ZAP active scan ─────────────────
                emit("⚔️ ZAP active attack simulation...",
                     36, tool="zap_ascan", et="phase")
                zap.active_scan(
                    target_url, scan_id,
                    lambda m, p, **kw: emit(
                        m, p, et="attack", **kw
                    ),
                    intensity=intensity,
                )
                zap_alerts = zap.get_alerts(target_url)
                zap_f = zap.parse_alerts(
                    zap_alerts, scan_id
                )
                all_findings += zap_f
                flush_findings()
                emit(
                    f"✅ ZAP: "
                    f"{len([f for f in zap_f if f.get('attack_worked')])}"
                    f" vulnerabilities found",
                    61, tool="zap",
                )
                _save_attack_surface(
                    scan_id, target_url,
                    discovered_urls, all_findings, db,
                )

                # 7.5 ── JavaScript Deep Scanner ─────────────
                if is_enabled("js_deep_scan") and intensity != "quick":
                    emit("📜 Scanning JavaScript files for secrets...",
                         36, tool="js_scanner", et="phase")
                    try:
                        from packages.scanner.js_deep_scanner import JSDeepScanner
                        js_scanner = JSDeepScanner(target_url)
                        js_f = js_scanner.scan(discovered_urls, scan_id)
                        all_findings += js_f
                        flush_findings()
                        emit(f"✅ JS Scan: {len(js_f)} sensitive items found", 37, tool="js_scanner")
                    except Exception as e:
                        logger.warning(f"JS deep scan failed: {e}")
                        emit(f"⚠️ JS scan skipped: {str(e)[:40]}", 37, tool="js_scanner")
                _save_attack_surface(
                    scan_id, target_url,
                    discovered_urls or [target_url],
                    all_findings, db,
                )

                # 7.8 ── Deep Audit on Discovered Surface ────────
                if is_enabled("js_deep_scan") and discovered_urls and intensity != "quick":
                    emit("🛡️ Running deep audit on discovered surface...",
                         61, tool="deep_audit", et="phase")

                    # Sample URLs to avoid infinite loops/extreme duration
                    sample_urls = list(set(discovered_urls[:15]))

                    # Deep CORS
                    from packages.scanner.cors_service import CorsService
                    cors_svc = CorsService()
                    for d_url in sample_urls:
                        if d_url == target_url:
                            continue
                        deep_cors = cors_svc.scan(d_url)
                        for df in deep_cors:
                            df["scan_id"] = uuid.UUID(scan_id)
                            df["attack_worked"] = True if df["severity"] in ["High", "Medium"] else False
                            all_findings.append(df)

                    # Deep Cookies
                    from packages.scanner.cookie_checker import CookieChecker
                    cookie_svc = CookieChecker()
                    for d_url in sample_urls:
                        if d_url == target_url:
                            continue
                        deep_cookies = cookie_svc.check(d_url, scan_id)
                        all_findings += deep_cookies
                        flush_findings()

                    # Deep Console Harvest
                    from packages.scanner.console_harvester_service import ConsoleHarvesterService
                    harvester = ConsoleHarvesterService()
                    for d_url in sample_urls[:5]:
                        if d_url == target_url:
                            continue
                        deep_forensics = harvester.scan(d_url, scan_id)
                        all_findings += deep_forensics
                        flush_findings()

                    emit(f"✅ Deep Audit complete: {len(sample_urls)} paths verified", 62, tool="deep_audit")

            except Exception as zap_err:
                logger.warning(f"ZAP/discovery phase error: {zap_err}")
                emit(f"⚠️ Discovery phase error: {str(zap_err)[:60]}", 61, tool="zap")
                _save_attack_surface(
                    scan_id, target_url,
                    discovered_urls or [target_url],
                    all_findings, db,
                )
        else:
            discovered_urls = [target_url]
            emit("⏭️ ZAP baseline scan skipped by custom selection", 35, tool="zap")

        # 8 ── Parameter extraction ─────────────────
        if is_enabled("param_extractor"):
            emit("🔬 Extracting input parameters...",
                 62, tool="param_extractor")
            from packages.scanner.param_extractor \
                import ParamExtractor
            params = ParamExtractor().extract(
                target_url, discovered_urls
            )
        else:
            params = {"get_params": [], "post_params": []}
            emit("⏭️ Parameter extraction skipped by custom selection", 62, tool="param_extractor")
        get_params  = params["get_params"]
        post_params = params["post_params"]
        
        # Merge forms discovered by the Breach Bot interaction
        if bot_forms:
            for bf in bot_forms:
                # Avoid duplicates
                if not any(p["url"] == bf["url"] for p in post_params):
                    post_params.append({
                        "url": bf["url"],
                        "method": bf["method"],
                        "params": bf["params"],
                        "source": "breach_bot"
                    })

        emit(
            f"✅ Found {len(get_params)} GET params,"
            f" {len(post_params)} forms ({len(bot_forms)} from Bot)",
            64, tool="param_extractor",
        )

        # 8.5 ── Auth Strength & policy ─────────────
        if is_enabled("auth_strength"):
            emit("🔐 Auditing authentication strength...",
                 64, tool="auth_strength", et="phase")
            try:
                from packages.scanner.auth_strength_service import AuthStrengthService
                auth_svc = AuthStrengthService(target_url)
                auth_f = auth_svc.scan(post_params, scan_id)
                all_findings += auth_f
                flush_findings()
                emit(f"✅ Auth Audit: {len(auth_f)} issues detected", 65, tool="auth_strength")
            except Exception as e:
                logger.warning(f"Auth strength scan failed: {e}")
                emit(f"⚠️ Auth audit skipped: {str(e)[:40]}", 65, tool="auth_strength")

        # 8.8 ── Open Redirect Phishing Chain ────────
        if is_enabled("redirect_chain"):
            emit("🔗 Probing for Open Redirect chains...",
                 65, tool="redirect_chain", et="phase")
            try:
                from packages.scanner.redirect_chain_service import RedirectChainService
                redirect_svc = RedirectChainService()
                redirect_f = redirect_svc.scan(
                    target_url, scan_id, discovered_urls,
                    progress_callback=lambda m, p, **kw: emit(m, p, tool="redirect_chain", **kw)
                )
                all_findings += redirect_f
                flush_findings()
                emit(f"✅ Redirect Audit: {len(redirect_f)} chains confirmed", 65, tool="redirect_chain")
            except Exception as e:
                logger.warning(f"Redirect chain scan failed: {e}")
                emit(f"⚠️ Redirect audit skipped: {str(e)[:40]}", 65, tool="redirect_chain")

        # 9 ── Nuclei ───────────────────────────────
        if is_enabled("nuclei"):
            from packages.scanner.nuclei_service \
                import NucleiService
            nuclei_f = NucleiService().scan(
                target_url, scan_id,
                lambda m, p, **kw: emit(m, p, **kw),
                intensity=intensity,
                discovered_urls=discovered_urls,
            )
            all_findings += nuclei_f
            flush_findings()
            emit(
                f"✅ Nuclei: "
                f"{len([f for f in nuclei_f if f.get('attack_worked')])}"
                f" CVEs/templates matched",
                65, tool="nuclei",
            )
        else:
            emit("⏭️ Nuclei checks skipped by custom selection", 65, tool="nuclei")

        # 10 ── SQLMap (deep/aggressive only) ───────
        if is_enabled("sqlmap") and intensity in ["deep", "aggressive"] and \
           (get_params or post_params):
            emit("💉 Targeted SQL injection testing...",
                 66, tool="sqlmap", et="phase")
            from packages.scanner.sqlmap_service \
                import SQLMapService
            sql_f = SQLMapService().scan_parameters(
                scan_id, get_params, post_params,
                lambda m, p, **kw: emit(
                    m, p, et="attack", **kw
                ),
                intensity=intensity,
            )
            all_findings += sql_f
            flush_findings()
            vuln_sql = [f for f in sql_f
                        if f.get("attack_worked")]
            if vuln_sql:
                emit(
                    f"🔴 SQLMap CONFIRMED: "
                    f"{len(vuln_sql)} injections!",
                    78, tool="sqlmap",
                    result="vulnerable",
                )
            else:
                emit(
                    "✅ SQLMap: No injections found",
                    78, tool="sqlmap",
                )

        # 11 ── XSStrike ────────────────────────────
        if is_enabled("xsstrike") and intensity in ["deep", "aggressive"] and \
           get_params:
            emit("🎯 Advanced XSS testing...",
                 79, tool="xsstrike", et="attack")
            from packages.scanner.xsstrike_service \
                import XSStrikeService
            xss_f = XSStrikeService().scan(
                scan_id, get_params,
                lambda m, p, **kw: emit(
                    m, p, et="attack", **kw
                ),
            )
            all_findings += xss_f
            flush_findings()
            vuln_xss = [f for f in xss_f
                        if f.get("attack_worked")]
            if vuln_xss:
                emit(
                    f"🔴 XSS CONFIRMED: "
                    f"{len(vuln_xss)} endpoints!",
                    81, tool="xsstrike",
                    result="vulnerable",
                )
            else:
                emit(
                    "✅ XSS: Parameters appear safe",
                    81, tool="xsstrike",
                )

        # 11.5 ── Commix (OS command injection) ──────
        if is_enabled("commix") and intensity in ["deep", "aggressive"] and \
           get_params:
            emit(
                "💀 OS command injection (Commix)...",
                82, tool="commix", et="phase",
            )
            from packages.scanner.commix_service \
                import CommixService
            cx_f = CommixService().scan_parameters(
                scan_id, get_params,
                lambda m, p, **kw: emit(
                    m, p, et="attack", **kw
                ),
                intensity=intensity,
            )
            all_findings += cx_f
            flush_findings()
            vuln_cx = [
                f for f in cx_f
                if f.get("attack_worked")
            ]
            if vuln_cx:
                emit(
                    f"🔴 Commix: {len(vuln_cx)} "
                    f"command injection signal(s)",
                    84, tool="commix",
                    result="vulnerable",
                )
            else:
                emit(
                    "✅ Commix: no command injection "
                    "confirmed",
                    84, tool="commix",
                )

        # 11.8 ── HTTP Request Smuggling ───────────
        if is_enabled("smuggling") and intensity in ["deep", "aggressive"]:
            emit("🚇 Testing HTTP Request Smuggling...",
                 85, tool="smuggling", et="phase")
            from packages.scanner.smuggling_service \
                import test_http_smuggling
            
            smuggling_f = test_http_smuggling(
                target_url, scan_id, 
                lambda m, p, **kw: emit(m, p, **kw)
            )
            all_findings += smuggling_f
            flush_findings()
            vuln_smuggling = sum(1 for f in smuggling_f if f.get("attack_worked"))
            if vuln_smuggling > 0:
                emit(f"🚨 HTTP Smuggling CONFIRMED: {vuln_smuggling} variant(s) found!", 86, tool="smuggling", result="vulnerable")
            else:
                emit("✅ HTTP Smuggling: All tests passed", 86, tool="smuggling")

        # 12 ── Nikto ───────────────────────────────
        if is_enabled("nikto"):
            from packages.scanner.nikto_service \
                import NiktoService
            nikto_f = NiktoService().scan(
                target_url, scan_id,
                lambda m, p, **kw: emit(m, p, **kw),
                discovered_urls=discovered_urls,
            )
            all_findings += nikto_f
            flush_findings()
            emit(
                f"✅ Nikto: "
                f"{len([f for f in nikto_f if f.get('attack_worked')])}"
                f" server issues",
                87, tool="nikto",
            )
        else:
            emit("⏭️ Nikto scan skipped by custom selection", 87, tool="nikto")

        # Stress test (standard and above)
        if is_enabled("stress_test") and intensity in ["standard", "deep", "aggressive"]:
            emit(
                "⚡ Testing rate limits and auth controls...",
                76, tool="stress", et="phase",
            )
            from packages.scanner.stress_service \
                import StressTestService
            stress_f = StressTestService().test_rate_limiting(
                target_url, scan_id,
                lambda m, p, **kw: emit(
                    m, p, **kw
                ),
            )
            all_findings += stress_f
            flush_findings()

            # Browser Refresh / DoS Timing Attack
            if is_enabled("browser_dos"):
                from packages.scanner.browser_dos_service import BrowserDosService
                dos_svc = BrowserDosService()
                dos_f = dos_svc.scan(
                    target_url, scan_id, intensity=intensity,
                    progress_callback=lambda m, p, **kw: emit(m, p, tool="browser_dos", **kw)
                )
                all_findings += dos_f
                flush_findings()

        # 13 ── Score + save ────────────────────────
        emit("📊 Calculating risk score...",
             88, tool="analysis")

        # Deduplicate findings before processing
        unique_findings = []
        seen_finding_keys = set()
        for f in all_findings:
            key = (f.get("vuln_type", ""), f.get("url", ""), f.get("parameter", ""))
            if key not in seen_finding_keys:
                seen_finding_keys.add(key)
                unique_findings.append(f)
        all_findings = unique_findings

        score, breakdown = calculate_risk_score(all_findings)
        grade = get_risk_grade(score)

        total_vuln = len([
            f for f in all_findings
            if f.get("attack_worked")
        ])
        total_def = len([
            f for f in all_findings
            if not f.get("attack_worked") and
            f.get("was_attempted")
        ])

        emit(
            f"💾 Saving "
            f"{len(all_findings)} results...",
            90, tool="analysis",
        )
        flush_findings()  # Final flush — saves any remaining unflushed findings

        # AI fixes (Disabled: now user-triggered)
        # emit("🤖 Queuing AI fix generation...", 93, tool="ai")
        # from workers.tasks.ai_tasks \
        #     import generate_ai_fixes
        # generate_ai_fixes.apply_async(
        #     args=[scan_id],
        #     queue="ai",
        #     countdown=3,
        # )

        # Finalize
        start_t = scan.started_at or datetime.utcnow()
        dur = int(
            (datetime.utcnow() - start_t).total_seconds()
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
            "────────────────────────────────────────",
            100, et="phase"
        )
        emit(
            f"✅ SUCCESS: Scan complete! "
            f"Result: {grade} ({score}/100)",
            100, et="complete",
        )
        emit(
            f"📊 Final Stats: {total_vuln} vulns | {total_def} defended",
            100, et="info"
        )
        emit(
            "🏁 Core systems standing down.",
            100, et="info"
        )

    except ScanCancelledException:
        logger.info(f"DAST task {scan_id} stopped cleanly due to user cancellation.")
        return
    except Exception as e:
        logger.error(
            f"DAST {scan_id} failed: {e}",
            exc_info=True,
        )
        try:
            update_scan(
                scan_id, db,
                status="failed",
                error_message=str(e)[:500],
                current_phase="Failed",
            )
        except Exception:
            pass
        emit(
            "────────────────────────────────────────",
            0, et="error"
        )
        emit(
            f"❌ FAILURE: Scan aborted: {str(e)[:100]}",
            0, event_type="error",
        )
        emit(
            "⚠️ Check your target connectivity or credentials.",
            0, event_type="error",
        )
    finally:
        db.close()


def _save_attack_surface(
    scan_id, target_url,
    all_urls, findings, db,
):
    try:
        from urllib.parse import urlparse

        nodes = {}
        for url in all_urls[:100]:
            path = urlparse(url).path or "/"
            if path not in nodes:
                nodes[path] = {
                    "id":        path,
                    "label":
                        path[:30] + "..."
                        if len(path) > 30 else path,
                    "full_url":  url,
                    "risk":      "safe",
                    "vuln_count": 0,
                    "vulns":     [],
                }

        SEV_RANK = {
            "critical": 4, "high": 3,
            "medium": 2, "low": 1, "safe": 0,
        }
        for f in findings:
            if not f.get("url") or \
               not f.get("attack_worked"):
                continue
            p = urlparse(f["url"]).path or "/"
            if p in nodes:
                nodes[p]["vuln_count"] += 1
                nodes[p]["vulns"].append(
                    f.get("vuln_type", "")
                )
                sev = f.get("severity", "info")
                cur = nodes[p]["risk"]
                if SEV_RANK.get(sev, 0) > \
                   SEV_RANK.get(cur, 0):
                    nodes[p]["risk"] = sev

        edges = []
        seen_edges = set()
        for path in list(nodes.keys()):
            parts = path.rstrip("/").split("/")
            if len(parts) > 1:
                parent = "/".join(parts[:-1]) or "/"
                if parent in nodes:
                    key = f"{parent}→{path}"
                    if key not in seen_edges:
                        edges.append({
                            "source": parent,
                            "target": path,
                        })
                        seen_edges.add(key)

        # Root node
        if "/" not in nodes:
            nodes["/"] = {
                "id":        "/",
                "label":     "/",
                "full_url":  target_url,
                "risk":      "safe",
                "vuln_count": 0,
                "vulns":     [],
            }

        existing = db.query(AttackSurface).filter(
            AttackSurface.scan_id ==
            uuid.UUID(scan_id)
        ).first()
        if existing:
            existing.nodes = list(nodes.values())
            existing.edges = edges
            existing.discovered_urls = all_urls[:200]
        else:
            surf = AttackSurface(
                scan_id=uuid.UUID(scan_id),
                nodes=list(nodes.values()),
                edges=edges,
                discovered_urls=all_urls[:200],
            )
            db.add(surf)
        db.commit()
    except Exception as e:
        logger.warning(
            f"Attack surface save failed: {e}"
        )
