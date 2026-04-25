"""
OpenRouter Provider
───────────────────
Docs: https://openrouter.ai/docs
API:  OpenAI-compatible  /v1/chat/completions
Key:  OPENROUTER_API_KEY  (set in .env)

How to add a new model to this provider
────────────────────────────────────────
1. Find the model slug at  https://openrouter.ai/models
   Example: "mistralai/mistral-7b-instruct:free"
2. In .env, set the role that should use it:
       AI_ROLE_SCAN_CHAT_MODEL=mistralai/mistral-7b-instruct:free
       AI_ROLE_SCAN_CHAT_FALLBACK_MODEL=meta-llama/llama-3.3-70b-instruct:free
3. That's it. The Orchestrator will pass the model_id here automatically.

Free models available (as of April 2026):
   meta-llama/llama-3.3-70b-instruct:free
   mistralai/mistral-7b-instruct:free
   google/gemma-2-9b-it:free
   meta-llama/llama-3-8b-instruct:free
   qwen/qwen-2.5-7b-instruct:free
"""
import os
import time
import logging
from typing import List, Dict, Any, Optional

import httpx
from .base import BaseProvider

logger = logging.getLogger(__name__)

# How many times to retry on rate-limit / transient 5xx
_MAX_RETRIES = int(os.getenv("OPENROUTER_HTTP_RETRIES", "5"))


def _retry_wait(response: httpx.Response, attempt: int) -> float:
    ra = (response.headers.get("Retry-After") or "").strip()
    if ra:
        try:
            return min(float(ra), 120.0)
        except ValueError:
            pass
    return min(2.0 ** attempt + 0.5, 45.0)


class OpenRouterProvider(BaseProvider):
    provider_name = "openrouter"

    def _base_url(self) -> str:
        return os.getenv(
            "OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1"
        ).rstrip("/")

    def _headers(self) -> dict:
        api_key = os.getenv("OPENROUTER_API_KEY", "")
        if not api_key:
            raise RuntimeError(
                "OPENROUTER_API_KEY is not set in .env"
            )
        return {
            "Authorization": f"Bearer {api_key}",
            "HTTP-Referer": "https://shieldsentinel.io",
            "X-Title": "ShieldSentinel",
            "Content-Type": "application/json",
        }

    def chat(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 1500,
        temperature: float = 0.2,
    ) -> str:
        """
        Call OpenRouter with the given model_id.
        model_id comes from .env — never hardcoded in business logic.
        """
        msgs = []
        if system_prompt:
            msgs.append({"role": "system", "content": system_prompt})
        msgs.extend(messages)

        url = f"{self._base_url()}/chat/completions"
        body = {
            "model": model_id,
            "messages": msgs,
            "max_tokens": max_tokens,
            "temperature": temperature,
        }

        with httpx.Client(timeout=90.0) as client:
            for attempt in range(_MAX_RETRIES):
                resp = client.post(url, headers=self._headers(), json=body)

                if resp.status_code < 400:
                    data = resp.json()
                    if "error" in data:
                        raise RuntimeError(
                            data["error"].get("message", "OpenRouter API error")
                        )
                    return (
                        data["choices"][0]["message"]["content"]
                    )

                if resp.status_code in (429, 500, 502, 503, 504):
                    if attempt < _MAX_RETRIES - 1:
                        wait = _retry_wait(resp, attempt)
                        logger.warning(
                            f"[openrouter] HTTP {resp.status_code} on "
                            f"{model_id}, retry in {wait:.1f}s"
                        )
                        time.sleep(wait)
                        continue

                # Non-retryable error
                try:
                    err = resp.json().get("error", {})
                    msg = err.get("message", resp.text)
                except Exception:
                    msg = resp.text
                raise RuntimeError(f"OpenRouter {resp.status_code}: {msg}")

        raise RuntimeError("OpenRouter: max retries exceeded")

    def chat_json(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 2000,
    ) -> Dict[str, Any]:
        raw = self.chat(messages, model_id, system_prompt, max_tokens)
        return self._parse_json(raw)

    # ── Streaming helper (used by chat.py) ──────────────────────
    async def stream_tokens(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: str,
        max_tokens: int = 800,
        temperature: float = 0.3,
    ):
        """
        Async generator that yields string tokens as they arrive.
        Usage in chat.py:
            async for token in provider.stream_tokens(...):
                yield f"data: {json.dumps({'token': token})}\n\n"
        """
        import httpx as _httpx
        msgs = [{"role": "system", "content": system_prompt}] + messages
        url = f"{self._base_url()}/chat/completions"
        body = {
            "model": model_id,
            "messages": msgs,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "stream": True,
        }
        async with _httpx.AsyncClient(timeout=180.0) as client:
            async with client.stream(
                "POST", url, headers=self._headers(), json=body
            ) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if not line or not line.startswith("data:"):
                        continue
                    payload = line.removeprefix("data:").strip()
                    if payload == "[DONE]":
                        break
                    try:
                        import json as _json
                        obj = _json.loads(payload)
                        piece = (
                            obj.get("choices", [{}])[0]
                            .get("delta", {})
                            .get("content", "")
                        )
                        if piece:
                            yield piece
                    except Exception:
                        continue
