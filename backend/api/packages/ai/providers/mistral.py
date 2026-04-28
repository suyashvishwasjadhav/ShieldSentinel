"""
Mistral Provider
────────────────
Docs: https://docs.mistral.ai
API:  https://api.mistral.ai/v1/chat/completions  (OpenAI-compatible)
Key:  MISTRAL_API_KEY  (set in .env)

How to add a new model to this provider
────────────────────────────────────────
1. Find model ID at  https://docs.mistral.ai/getting-started/models
2. In .env, assign it to a role:
       AI_ROLE_PDF_SUMMARY_MODEL=mistral-small-latest
       AI_ROLE_PDF_SUMMARY_FALLBACK_MODEL=open-mistral-nemo
3. Done. The Orchestrator passes model_id here.

Available models (as of April 2026):
   mistral-small-latest    ← best value: smart + fast
   open-mistral-nemo       ← cheapest + fastest (experimental tier)
   mistral-large-latest    ← most powerful paid
   codestral-latest        ← code specialist
   pixtral-large-latest    ← vision tasks
   mistral-ocr-latest      ← OCR / document extraction
"""
import os
import logging
from typing import List, Dict, Any, Optional
import json

import httpx
from .base import BaseProvider

logger = logging.getLogger(__name__)

_MISTRAL_BASE = "https://api.mistral.ai/v1"


class MistralProvider(BaseProvider):
    provider_name = "mistral"

    def _headers(self) -> dict:
        api_key = os.getenv("MISTRAL_API_KEY", "")
        if not api_key:
            raise RuntimeError("MISTRAL_API_KEY is not set in .env")
        return {
            "Authorization": f"Bearer {api_key}",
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
        Call Mistral with the given model_id.
        model_id comes from .env — never hardcoded in business logic.

        Example model_id values:
            mistral-small-latest
            codestral-latest
        """
        msgs = []
        if system_prompt:
            msgs.append({"role": "system", "content": system_prompt})
        msgs.extend(messages)

        body = {
            "model": model_id,
            "messages": msgs,
            "max_tokens": max_tokens,
            "temperature": temperature,
        }

        try:
            with httpx.Client(timeout=90.0) as client:
                resp = client.post(
                    f"{_MISTRAL_BASE}/chat/completions",
                    headers=self._headers(),
                    json=body,
                )
                resp.raise_for_status()
                data = resp.json()
                return data["choices"][0]["message"]["content"]
        except httpx.HTTPStatusError as e:
            logger.error(
                f"[mistral] model={model_id} HTTP {e.response.status_code}"
            )
            raise RuntimeError(
                f"Mistral HTTP {e.response.status_code}: {e.response.text[:200]}"
            ) from e
        except Exception as e:
            logger.error(f"[mistral] model={model_id} error: {str(e)[:200]}")
            raise RuntimeError(f"Mistral error: {str(e)[:200]}") from e

    def chat_json(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 2000,
    ) -> Dict[str, Any]:
        raw = self.chat(messages, model_id, system_prompt, max_tokens)
        return self._parse_json(raw)

    async def stream_tokens(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 1500,
        temperature: float = 0.2,
    ):
        msgs = []
        if system_prompt:
            msgs.append({"role": "system", "content": system_prompt})
        msgs.extend(messages)

        body = {
            "model": model_id,
            "messages": msgs,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "stream": True,
        }

        try:
            async with httpx.AsyncClient(timeout=90.0) as client:
                async with client.stream(
                    "POST",
                    f"{_MISTRAL_BASE}/chat/completions",
                    headers=self._headers(),
                    json=body,
                ) as resp:
                    resp.raise_for_status()
                    async for line in resp.aiter_lines():
                        if line.startswith("data: "):
                            data_str = line[len("data: "):].strip()
                            if data_str == "[DONE]":
                                break
                            try:
                                chunk = json.loads(data_str)
                                token = chunk["choices"][0]["delta"].get("content", "")
                                if token:
                                    yield token
                            except Exception:
                                continue
        except Exception as e:
            logger.error(f"[mistral] streaming failed: {e}")
            yield f"\n[Streaming Error: {str(e)[:50]}]"
