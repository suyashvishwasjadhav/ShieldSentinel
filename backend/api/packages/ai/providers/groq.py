"""
Groq Provider
─────────────
Docs: https://console.groq.com/docs
API:  OpenAI-compatible  /openai/v1/chat/completions
Key:  GROQ_API_KEY  (set in .env)

How to add a new model to this provider
────────────────────────────────────────
1. Find the model ID at  https://console.groq.com/docs/models
2. In .env, assign it to a role:
       AI_ROLE_IDE_FIX_MODEL=llama-3.3-70b-versatile
       AI_ROLE_IDE_FIX_FALLBACK_MODEL=llama-3.1-8b-instant
3. Done. The Orchestrator passes model_id here.

Available models (as of April 2026):
   llama-3.3-70b-versatile          ← best quality
   llama-3.1-8b-instant             ← fastest / cheapest
   meta-llama/llama-4-scout-17b-16e-instruct
   qwen/qwen3-32b
   mixtral-8x7b-32768
   whisper-large-v3-turbo           ← audio only, not for chat
"""
import os
import logging
from typing import List, Dict, Any, Optional

from .base import BaseProvider

logger = logging.getLogger(__name__)


class GroqProvider(BaseProvider):
    provider_name = "groq"

    def _client(self):
        from groq import Groq
        api_key = os.getenv("GROQ_API_KEY", "")
        if not api_key:
            raise RuntimeError("GROQ_API_KEY is not set in .env")
        return Groq(api_key=api_key)

    def chat(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 1500,
        temperature: float = 0.2,
    ) -> str:
        """
        Call Groq with the given model_id.
        model_id comes from .env — never hardcoded in business logic.
        """
        msgs = []
        if system_prompt:
            msgs.append({"role": "system", "content": system_prompt})
        msgs.extend(messages)

        try:
            resp = self._client().chat.completions.create(
                model=model_id,
                messages=msgs,
                max_tokens=max_tokens,
                temperature=temperature,
                timeout=60,
            )
            return resp.choices[0].message.content
        except Exception as e:
            logger.error(f"[groq] model={model_id} error: {str(e)[:200]}")
            raise RuntimeError(f"Groq error: {str(e)[:200]}") from e

    def chat_json(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 2000,
    ) -> Dict[str, Any]:
        raw = self.chat(messages, model_id, system_prompt, max_tokens)
        return self._parse_json(raw)

    # ── Streaming helper (used by chat.py as fallback) ──────────
    def stream_tokens(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: str,
        max_tokens: int = 800,
        temperature: float = 0.3,
    ):
        """
        Sync generator yielding string tokens via Groq streaming.
        Wrap in asyncio.to_thread() when calling from async code.

        Usage in chat.py:
            for token in groq_provider.stream_tokens(...):
                yield f"data: {json.dumps({'token': token})}\n\n"
        """
        msgs = [{"role": "system", "content": system_prompt}] + messages
        stream = self._client().chat.completions.create(
            model=model_id,
            messages=msgs,
            max_tokens=max_tokens,
            temperature=temperature,
            stream=True,
        )
        for chunk in stream:
            delta = chunk.choices[0].delta.content or ""
            if delta:
                yield delta
