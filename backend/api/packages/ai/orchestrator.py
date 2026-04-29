"""
AI Orchestrator — The Central Brain
════════════════════════════════════
This is the ONLY file that the rest of the app talks to for AI.
No model names ever appear in chat.py, ide.py, ai_fix_service.py, etc.

How it works
────────────
1. Each task (e.g. SCAN_CHAT, AI_FIX) has a MAIN provider + FALLBACK.
2. The Orchestrator reads provider/model from  packages/ai/ai_models.py
3. It tries MAIN, then FALLBACK automatically.
4. Business logic files just call:
       ai_orchestrator.chat(role=AIRole.SCAN_CHAT, messages=[...])

How to add a NEW task / role
─────────────────────────────
1. Add a constant to AIRole class below:
       MY_NEW_TASK = "MY_NEW_TASK"
2. Add an entry in  packages/ai/ai_models.py → MODEL_REGISTRY:
       "MY_NEW_TASK": ModelConfig(
           provider="groq",  model="llama-3.3-70b-versatile",
           fallback_provider="openrouter",
           fallback_model="meta-llama/llama-3.3-70b-instruct:free",
       )
3. Call it from any task file:
       from packages.ai.orchestrator import ai_orchestrator, AIRole
       result = ai_orchestrator.chat(role=AIRole.MY_NEW_TASK, messages=[...])

How to add a NEW provider
──────────────────────────
1. Create  packages/ai/providers/myprovider.py  (subclass BaseProvider)
2. Register in PROVIDER_MAP below:  "myprovider": MyProvider
3. Use "myprovider" as the provider value in ai_models.py
"""
import logging
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)


# ── Task Role IDs ─────────────────────────────────────────────────
class AIRole:
    """
    Central registry of all AI task names.
    Each name here must have a matching entry in  ai_models.py → MODEL_REGISTRY.
    """
    # Chat assistant for a completed scan result page
    SCAN_CHAT         = "SCAN_CHAT"

    # Background job: generates code fixes for vulnerabilities
    AI_FIX            = "AI_FIX"

    # Background job: generates WAF rules for vulnerabilities
    WAF_GEN           = "WAF_GEN"

    # IDE inline "Fix with AI" button (single-line fix)
    IDE_FIX           = "IDE_FIX"

    # IDE chat panel (context-aware code assistant)
    IDE_CHAT          = "IDE_CHAT"

    # Visual bot: analyses screenshots for dark patterns / UX audit
    VISUAL_AUDIT      = "VISUAL_AUDIT"

    # PDF report: AI-generated executive summary paragraph
    PDF_SUMMARY       = "PDF_SUMMARY"

    # ── Add new roles here ──────────────────────────────────────
    # 1. Define  MY_ROLE = "MY_ROLE"  here
    # 2. Add matching ModelConfig in  ai_models.py → MODEL_REGISTRY
    # 3. Call:  ai_orchestrator.chat(role=AIRole.MY_ROLE, messages=[...])
    # ─────────────────────────────────────────────────────────────


# ── Provider Registry ─────────────────────────────────────────────
# Maps the provider name string (used in ai_models.py) → provider class.
# To add a new provider: import its class above, add a line here.
def _build_provider_map():
    from packages.ai.providers.openrouter import OpenRouterProvider
    from packages.ai.providers.groq import GroqProvider
    from packages.ai.providers.google_ai import GoogleAIProvider
    from packages.ai.providers.nvidia import NvidiaProvider
    from packages.ai.providers.mistral import MistralProvider
    from packages.ai.providers.vertex import VertexAIProvider

    return {
        # key must match the provider= value in ai_models.py ModelConfig
        "openrouter": OpenRouterProvider,
        "groq":       GroqProvider,
        "google":     GoogleAIProvider,
        "nvidia":     NvidiaProvider,
        "mistral":    MistralProvider,
        "vertex":     VertexAIProvider,
        # ── Add new providers here ────────────────────────────────
        # "myprovider": MyProvider,
    }


class AIOrchestrator:
    """
    Singleton-style orchestrator.
    Import the pre-built instance:
        from packages.ai.orchestrator import ai_orchestrator, AIRole
    """

    def __init__(self):
        self._provider_cache: dict = {}
        self._provider_map = None

    def _get_provider_map(self):
        if self._provider_map is None:
            self._provider_map = _build_provider_map()
        return self._provider_map

    def _get_provider(self, provider_name: str):
        """Lazily instantiate and cache providers."""
        if provider_name not in self._provider_cache:
            pm = self._get_provider_map()
            cls = pm.get(provider_name)
            if cls is None:
                raise RuntimeError(
                    f"Unknown AI provider: '{provider_name}'. "
                    f"Available: {list(pm.keys())}"
                )
            self._provider_cache[provider_name] = cls()
        return self._provider_cache[provider_name]

    def _resolve_role(self, role: str) -> tuple:
        """
        Fetch main + fallback provider/model for a given role.
        Reads from ai_models.py → MODEL_REGISTRY (not from .env).

        Returns: (main_provider, main_model, fallback_provider, fallback_model)
        """
        from packages.ai.ai_models import get_model_config
        cfg = get_model_config(role)
        return (
            cfg.provider,
            cfg.model,
            cfg.fallback_provider,
            cfg.fallback_model,
        )

    # ─────────────────────────────────────────────────────────────
    # Public API — used by all task files
    # ─────────────────────────────────────────────────────────────

    def chat(
        self,
        role: str,
        messages: List[Dict[str, str]],
        system_prompt: Optional[str] = None,
        max_tokens: int = 1500,
        temperature: float = 0.2,
    ) -> str:
        """
        Send a chat request using the provider/model assigned to `role`.
        Automatically falls back to the secondary provider on failure.

        Usage in chat.py:
            from packages.ai.orchestrator import ai_orchestrator, AIRole
            reply = ai_orchestrator.chat(
                role=AIRole.SCAN_CHAT,
                messages=history,
                system_prompt=system,
                max_tokens=800,
            )
        """
        main_p, main_m, fb_p, fb_m = self._resolve_role(role)

        # Try MAIN
        try:
            provider = self._get_provider(main_p)
            result = provider.chat(messages, main_m, system_prompt, max_tokens, temperature)
            logger.debug(f"[orchestrator] role={role} provider={main_p} model={main_m} ✓")
            return result
        except Exception as e:
            logger.warning(
                f"[orchestrator] role={role} MAIN {main_p}/{main_m} failed: "
                f"{str(e)[:120]} → trying fallback"
            )

        # Try FALLBACK
        if fb_p and fb_m:
            try:
                provider = self._get_provider(fb_p)
                result = provider.chat(messages, fb_m, system_prompt, max_tokens, temperature)
                logger.info(f"[orchestrator] role={role} FALLBACK {fb_p}/{fb_m} ✓")
                return result
            except Exception as e:
                logger.error(
                    f"[orchestrator] role={role} FALLBACK {fb_p}/{fb_m} also failed: "
                    f"{str(e)[:120]}"
                )

        raise RuntimeError(
            f"All AI providers failed for role '{role}'. "
            f"Check your API keys and .env configuration."
        )

    def chat_json(
        self,
        role: str,
        messages: List[Dict[str, str]],
        system_prompt: Optional[str] = None,
        max_tokens: int = 2000,
    ) -> Dict[str, Any]:
        """
        Same as chat() but expects and parses JSON from the model.

        Usage in ai_fix_service.py:
            result = ai_orchestrator.chat_json(
                role=AIRole.AI_FIX,
                messages=[{"role": "user", "content": prompt}],
                system_prompt=system,
                max_tokens=1800,
            )
        """
        main_p, main_m, fb_p, fb_m = self._resolve_role(role)

        # Try MAIN
        try:
            provider = self._get_provider(main_p)
            result = provider.chat_json(messages, main_m, system_prompt, max_tokens)
            if "error" not in result:
                return result
            raise RuntimeError(f"JSON parse error from {main_p}")
        except Exception as e:
            logger.warning(
                f"[orchestrator] chat_json role={role} MAIN {main_p}/{main_m} failed: "
                f"{str(e)[:120]} → trying fallback"
            )

        # Try FALLBACK
        if fb_p and fb_m:
            try:
                provider = self._get_provider(fb_p)
                return provider.chat_json(messages, fb_m, system_prompt, max_tokens)
            except Exception as e:
                logger.error(
                    f"[orchestrator] chat_json role={role} FALLBACK {fb_p}/{fb_m} failed: "
                    f"{str(e)[:120]}"
                )

        raise RuntimeError(
            f"All AI providers failed for role '{role}' (JSON mode). "
            f"Check your API keys and .env configuration."
        )

    async def stream_tokens(
        self,
        role: str,
        messages: List[Dict[str, str]],
        system_prompt: str,
        max_tokens: int = 800,
        temperature: float = 0.3,
    ):
        """
        Async generator for streaming tokens for a given role.
        Tries MAIN provider, if it fails or doesn't support streaming,
        tries FALLBACK provider.

        Usage in chat.py:
            async for token in ai_orchestrator.stream_tokens(
                AIRole.SCAN_CHAT, history, system
            ):
                yield f"data: {json.dumps({'token': token})}\n\n"
        """
        main_p, main_m, fb_p, fb_m = self._resolve_role(role)

        # ── Try MAIN ──────────────────────────────────────────
        try:
            provider = self._get_provider(main_p)
            if hasattr(provider, "stream_tokens"):
                async for token in provider.stream_tokens(
                    messages, main_m, system_prompt, max_tokens, temperature
                ):
                    yield token
                return
            else:
                # Provider doesn't support streaming, fallback to sync chat and yield chars
                res = provider.chat(messages, main_m, system_prompt, max_tokens, temperature)
                for char in res:
                    yield char
                return
        except Exception as e:
            logger.warning(
                f"[orchestrator] stream role={role} MAIN {main_p} failed: "
                f"{str(e)[:120]} → trying fallback"
            )

        # ── Try FALLBACK ──────────────────────────────────────
        if fb_p and fb_m:
            try:
                provider = self._get_provider(fb_p)
                if hasattr(provider, "stream_tokens"):
                    async for token in provider.stream_tokens(
                        messages, fb_m, system_prompt, max_tokens, temperature
                    ):
                        yield token
                else:
                    res = provider.chat(messages, fb_m, system_prompt, max_tokens, temperature)
                    for char in res:
                        yield char
            except Exception as e:
                logger.error(
                    f"[orchestrator] stream role={role} FALLBACK {fb_p} also failed: "
                    f"{str(e)[:120]}"
                )
                yield f"\n[System Error: AI streaming unavailable. {str(e)[:50]}]"

# ── Singleton instance — import this everywhere ──────────────────
# Usage:
#   from packages.ai.orchestrator import ai_orchestrator, AIRole
ai_orchestrator = AIOrchestrator()
