import os
import uuid
import logging
import asyncio
from datetime import datetime
from typing import Dict, Any, Optional
from playwright.async_api import async_playwright


logger = logging.getLogger(__name__)

class VisualBotService:
    """
    Bot that captures multi-device screenshots and uses AI to analyze the site's UI and security UX.
    """
    
    def __init__(self):
        from packages.ai.orchestrator import ai_orchestrator, AIRole
        self.orchestrator = ai_orchestrator
        self.role = AIRole.VISUAL_AUDIT
        self.upload_dir = os.getenv("UPLOAD_DIR", "/tmp/shieldsentinel/uploads")
        self.screenshot_dir = os.path.join(self.upload_dir, "screenshots")
        os.makedirs(self.screenshot_dir, exist_ok=True)

    async def run_visual_audit(self, target_url: str, scan_id: str, progress_callback=None) -> Dict[str, Any]:
        """
        Main entry point for the visual intelligence bot.
        """
        results = {
            "description": "AI analysis pending...",
            "security_ux_audit": "AI audit pending...",
            "desktop_screenshot": None,
            "mobile_screenshot": None,
            "site_title": "Unknown",
            "meta_description": None
        }

        try:
            if progress_callback: progress_callback("🤖 Visual Bot reaching target...", 2, tool="visual_bot")
            
            async with async_playwright() as p:
                browser = await p.chromium.launch(headless=True)
                
                # ── 1. Desktop Capture ──
                if progress_callback: progress_callback("📸 Capturing desktop viewport (1920x1080)...", 4, tool="visual_bot")
                desktop_page = await browser.new_page(viewport={"width": 1920, "height": 1080})
                await desktop_page.goto(target_url, wait_until="networkidle", timeout=60000)
                
                desktop_filename = f"desktop_{scan_id}.png"
                desktop_path = os.path.join(self.screenshot_dir, desktop_filename)
                await desktop_page.screenshot(path=desktop_path, full_page=False)
                results["desktop_screenshot"] = desktop_filename
                
                # Save to DB for cross-instance access
                await self._save_screenshot_to_db(scan_id, desktop_filename, desktop_path)
                
                # Metadata extraction
                results["site_title"] = await desktop_page.title()
                results["meta_description"] = await desktop_page.evaluate(
                    "() => document.querySelector('meta[name=\"description\"]')?.content || null"
                )
                
                # Content for AI
                page_text = await desktop_page.evaluate("() => document.body.innerText.slice(0, 5000)")
                page_html_snippet = await desktop_page.evaluate("() => document.documentElement.outerHTML.slice(0, 10000)")
                
                # ── 2. Mobile Capture ──
                if progress_callback: progress_callback("📸 Capturing mobile viewport (iPhone 13)...", 7, tool="visual_bot")
                mobile_page = await browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True)
                await mobile_page.goto(target_url, wait_until="networkidle", timeout=60000)
                
                mobile_filename = f"mobile_{scan_id}.png"
                mobile_path = os.path.join(self.screenshot_dir, mobile_filename)
                await mobile_page.screenshot(path=mobile_path, full_page=False)
                results["mobile_screenshot"] = mobile_filename

                # Save to DB for cross-instance access
                await self._save_screenshot_to_db(scan_id, mobile_filename, mobile_path)
                
                await browser.close()

            # ── 3. AI Analysis ──
            if progress_callback: progress_callback("🧠 AI analyzing site composition and UX safety...", 10, tool="visual_bot")
            
            ai_results = await self._analyze_with_ai(target_url, results["site_title"], results["meta_description"], page_text, page_html_snippet)
            results.update(ai_results)
            
            if progress_callback: progress_callback("✅ Visual reconnaissance mission complete.", 15, tool="visual_bot")

        except Exception as e:
            logger.error(f"Visual Bot failure: {e}", exc_info=True)
            error_text = str(e)
            if "Executable doesn't exist" in error_text:
                error_text = (
                    "Playwright browser binary is missing in the runtime. "
                    "Install browser deps in container image."
                )
            if progress_callback:
                progress_callback(
                    f"⚠️ Visual Bot encountered an error: {error_text[:120]}",
                    15,
                    tool="visual_bot",
                )
            results["error"] = error_text

        return results

    async def _save_screenshot_to_db(self, scan_id: str, filename: str, path: str):
        try:
            from models.base import SessionLocal
            from models.scan import ScanScreenshot
            import uuid
            
            with open(path, "rb") as f:
                data = f.read()
                
            db = SessionLocal()
            # Delete old one if exists to avoid dupes
            db.query(ScanScreenshot).filter(
                ScanScreenshot.scan_id == uuid.UUID(scan_id),
                ScanScreenshot.filename == filename
            ).delete()
            
            ss = ScanScreenshot(
                scan_id=uuid.UUID(scan_id),
                filename=filename,
                data=data
            )
            db.add(ss)
            db.commit()
            db.close()
            logger.info(f"Saved {filename} to DB for scan {scan_id}")
        except Exception as e:
            logger.error(f"Failed to save screenshot to DB: {e}")

    async def _analyze_with_ai(self, url: str, title: str, meta: str, text: str, html: str) -> Dict[str, str]:
        """
        Uses LLMRouter to generate description and security UX audit.
        """
        system_prompt = (
            "You are the ShieldSentinel Visual Intelligence Bot. Your job is to analyze a website's metadata, "
            "content, and structure to provide a concise summary and a security UX audit. "
            "Focus on identifying 'Dark Patterns', trust-building elements (or lack thereof), and general purpose."
        )
        
        user_prompt = (
            f"Analyze the following website data for {url}:\n"
            f"Title: {title}\n"
            f"Meta Description: {meta}\n"
            f"Page Text Snippet: {text[:2000]}\n\n"
            "Provide the output in JSON format with exactly two keys:\n"
            "1. 'description': A professional 2-3 sentence summary of what this site is and its primary function.\n"
            "2. 'security_ux_audit': A detailed evaluation (4-5 sentences) of the site's security UX. Mention if it looks "
            "trustworthy, uses manipulative UI (dark patterns), or has suspicious login/payment indicators."
        )

        try:
            # Groq or OpenRouter via Orchestrator
            response = self.orchestrator.chat_json(
                role=self.role,
                messages=[{"role": "user", "content": user_prompt}],
                system_prompt=system_prompt
            )
            
            return {
                "description": response.get("description", "Unable to generate description."),
                "security_ux_audit": response.get("security_ux_audit", "Unable to perform security audit.")
            }
        except Exception as e:
            logger.error(f"AI Analysis failed: {e}")
            return {
                "description": "AI analysis unavailable.",
                "security_ux_audit": "Security UX audit skipped due to AI error."
            }
