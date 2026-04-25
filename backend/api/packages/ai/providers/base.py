"""
Base class that every AI provider must implement.
If you add a new provider, subclass this and implement chat() and chat_json().
"""
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
import json
import re
import logging

logger = logging.getLogger(__name__)


class BaseProvider(ABC):
    """
    Abstract Base Class for all AI Providers.
    Guarantees the Orchestrator always has a consistent interface.

    How to add a new provider
    ─────────────────────────
    1. Create  packages/ai/providers/myprovider.py
    2. Subclass BaseProvider
    3. Implement chat() and chat_json()
    4. Register in packages/ai/orchestrator.py → PROVIDER_MAP dict
    5. Add API key to .env   →  MYPROVIDER_API_KEY=sk-...
    """

    provider_name: str = "base"  # override in each subclass

    @abstractmethod
    def chat(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 1500,
        temperature: float = 0.2,
    ) -> str:
        """
        Send a chat completion request and return a plain string.

        Args:
            messages:      List of {"role": "user"|"assistant", "content": "..."}
            model_id:      The exact model string for THIS provider
                           (comes from .env, never hardcoded here)
            system_prompt: Optional system instruction
            max_tokens:    Max output tokens
            temperature:   Sampling temperature

        Returns:
            Plain string response from the model.

        Raises:
            RuntimeError on API failure (Orchestrator catches this).
        """
        pass

    @abstractmethod
    def chat_json(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 2000,
    ) -> Dict[str, Any]:
        """
        Same as chat() but parses the response as JSON.
        Falls back to {"error": "...", "raw": "..."} on parse failure.
        """
        pass

    # ── Shared JSON parsing helper (all providers can use this) ──
    def _parse_json(self, raw: str) -> Dict[str, Any]:
        """Strip markdown fences and parse JSON from a model response."""
        if not raw:
            return {"error": "Empty response from AI"}
        clean = raw.strip()
        if "```json" in clean:
            clean = clean.split("```json")[-1].split("```")[0]
        elif "```" in clean:
            clean = clean.split("```")[1].split("```")[0]
        clean = clean.strip()

        try:
            return json.loads(clean)
        except json.JSONDecodeError:
            match = re.search(r"\{.*\}", clean, re.DOTALL)
            if match:
                try:
                    return json.loads(match.group())
                except json.JSONDecodeError:
                    pass
            logger.warning(
                f"[{self.provider_name}] JSON parse failed. raw[:100]={raw[:100]}"
            )
            return {"error": "JSON parse failed", "raw": raw[:200]}
