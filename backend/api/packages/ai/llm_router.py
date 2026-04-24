import os
import json
import re
import time
import logging
from typing import Optional

import httpx
from groq import Groq

logger = logging.getLogger(__name__)

def _openrouter_base() -> str:
    return os.getenv(
        "OPENROUTER_BASE_URL",
        "https://openrouter.ai/api/v1",
    ).rstrip("/")


def _openrouter_retry_wait(response: httpx.Response, attempt: int) -> float:
    ra = (response.headers.get("Retry-After") or "").strip()
    if ra:
        try:
            return min(float(ra), 120.0)
        except ValueError:
            pass
    return min(2.0 ** attempt + 0.5, 45.0)


OPENROUTER_HTTP_RETRIES = int(os.getenv("OPENROUTER_HTTP_RETRIES", "5"))

OPENROUTER_MODELS = [
    "openrouter/free",  # Universal free model router - most reliable
    "google/gemma-2-9b-it:free",
    "mistralai/mistral-7b-instruct:free",
    "meta-llama/llama-3-8b-instruct:free",
    "qwen/qwen-2.5-7b-instruct:free",
]

GROQ_MODELS = [
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "mixtral-8x7b-32768",
]


class LLMRouter:
    """
    Tries OpenRouter models in order.
    Falls back to Groq if all OpenRouter fail.
    """

    def __init__(self):
        self._extra_providers = []

    def add_provider(self, fn):
        self._extra_providers.append(fn)

    def chat(
        self,
        messages: list,
        system: str = "",
        max_tokens: int = 1500,
        temperature: float = 0.2,
    ) -> str:
        last_err = None
        or_key = os.getenv("OPENROUTER_API_KEY", "")

        # 1. Try OpenRouter models in order
        if or_key:
            for model in OPENROUTER_MODELS:
                try:
                    return self._openrouter(
                        model, messages, system,
                        max_tokens, temperature,
                    )
                except Exception as e:
                    logger.warning(
                        f"OpenRouter {model} failed: "
                        f"{str(e)[:80]}"
                    )
                    last_err = e
                    time.sleep(0.3)

        # 2. Try Groq models in order
        if os.getenv("GROQ_API_KEY", ""):
            for model in GROQ_MODELS:
                try:
                    return self._groq(
                        model, messages, system,
                        max_tokens, temperature,
                    )
                except Exception as e:
                    logger.warning(
                        f"Groq {model} failed: "
                        f"{str(e)[:80]}"
                    )
                    last_err = e
                    time.sleep(0.3)

        # 3. Try extra providers
        for provider_fn in self._extra_providers:
            try:
                return provider_fn(
                    messages, system, max_tokens
                )
            except Exception as e:
                last_err = e

        raise RuntimeError(
            f"All LLM providers failed. "
            f"Last error: {last_err}"
        )

    def chat_json(
        self,
        messages: list,
        system: str = "",
        max_tokens: int = 2000,
    ) -> dict:
        raw = self.chat(messages, system, max_tokens)
        return self._parse_json(raw)

    def _openrouter(
        self,
        model: str,
        messages: list,
        system: str,
        max_tokens: int,
        temperature: float,
    ) -> str:
        msgs = []
        if system:
            msgs.append({
                "role":    "system",
                "content": system,
            })
        msgs.extend(messages)

        api_key = os.getenv("OPENROUTER_API_KEY", "")
        if not api_key:
            raise RuntimeError("OPENROUTER_API_KEY not set")

        url = f"{_openrouter_base()}/chat/completions"
        hdrs = {
            "Authorization": f"Bearer {api_key}",
            "HTTP-Referer": "https://shieldsentinel.io",
            "X-Title": "ShieldSentinel",
            "Content-Type": "application/json",
        }
        body = {
            "model":       model,
            "messages":    msgs,
            "max_tokens":  max_tokens,
            "temperature": temperature,
        }
        with httpx.Client(timeout=75) as client:
            last_err: Optional[str] = None
            for attempt in range(OPENROUTER_HTTP_RETRIES):
                resp = client.post(url, headers=hdrs, json=body)
                if resp.status_code < 400:
                    data = resp.json()
                    if "error" in data:
                        err_msg = data["error"].get("message", "Unknown error")
                        logger.error(
                            f"OpenRouter API Error ({model}): {err_msg}"
                        )
                        raise RuntimeError(err_msg)
                    return (
                        data["choices"][0]
                        ["message"]["content"]
                    )
                if (
                    resp.status_code in (429, 500, 502, 503, 504)
                    and attempt < OPENROUTER_HTTP_RETRIES - 1
                ):
                    w = _openrouter_retry_wait(resp, attempt)
                    logger.warning(
                        f"OpenRouter {model} HTTP {resp.status_code}; "
                        f"retry in {w:.1f}s",
                    )
                    time.sleep(w)
                    continue
                try:
                    ej = resp.json().get("error", {})
                    last_err = ej.get("message", resp.text)
                except Exception:
                    last_err = resp.text
                raise RuntimeError(
                    last_err or f"HTTP {resp.status_code}"
                )

    def _groq(
        self,
        model: str,
        messages: list,
        system: str,
        max_tokens: int,
        temperature: float,
    ) -> str:
        gk = os.getenv("GROQ_API_KEY", "")
        if not gk:
            raise RuntimeError("GROQ_API_KEY not set")
        client = Groq(api_key=gk)
        msgs = []
        if system:
            msgs.append({
                "role":    "system",
                "content": system,
            })
        msgs.extend(messages)

        try:
            resp = client.chat.completions.create(
                model=model,
                messages=msgs,
                max_tokens=max_tokens,
                temperature=temperature,
                timeout=40,
            )
            return resp.choices[0].message.content
        except Exception as e:
            logger.error(f"Groq API Error ({model}): {str(e)}")
            raise e

    def _parse_json(self, raw: str) -> dict:
        clean = raw.strip()

        # Strip markdown code fences
        if "```json" in clean:
            clean = clean.split("```json")[-1].split("```")[0]
        elif "```" in clean:
            clean = clean.split("```")[-1].split("```")[0]
        clean = clean.strip()

        try:
            return json.loads(clean)
        except json.JSONDecodeError:
            match = re.search(
                r"\{.*\}", clean, re.DOTALL
            )
            if match:
                try:
                    return json.loads(match.group())
                except json.JSONDecodeError:
                    pass
            return {
                "error": "JSON parse failed",
                "raw":   raw[:200],
            }
