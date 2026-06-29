"""
Google AI Provider
──────────────────
Docs: https://ai.google.dev/docs
SDK:  google-generativeai
Key:  GEMINI_API_KEY  (set in .env)

How to add a new model to this provider
────────────────────────────────────────
1. Find model name at  https://ai.google.dev/models
2. In .env, assign it to a role:
       AI_ROLE_AI_FIX_MODEL=gemini-3-flash-preview
       AI_ROLE_AI_FIX_FALLBACK_MODEL=gemini-1.5-flash
3. Done. The Orchestrator passes model_id here.

Available models (as of April 2026):
   gemini-3-flash-preview    ← NEW flagship, up to 1M context (free tier)
   gemini-1.5-pro            ← best quality paid
   gemini-1.5-flash          ← fast & cheap paid
   gemini-1.0-pro            ← stable legacy

Install dependency:
   pip install google-generativeai
"""
import os
import logging
from typing import List, Dict, Any, Optional

from .base import BaseProvider

logger = logging.getLogger(__name__)


class GoogleAIProvider(BaseProvider):
    provider_name = "google"

    def _configure(self):
        import google.generativeai as genai  # type: ignore
        api_key = os.getenv("GEMINI_API_KEY", "")
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is not set in .env")
        genai.configure(api_key=api_key)
        return genai

    def _to_google_messages(
        self,
        messages: List[Dict[str, str]],
        system_prompt: Optional[str],
    ):
        """
        Convert OpenAI-style messages to Google's format.
        Google uses 'user' and 'model' (not 'assistant').
        System prompt is injected as the first user turn.
        """
        result = []
        if system_prompt:
            result.append({
                "role": "user",
                "parts": [f"[SYSTEM INSTRUCTION]\n{system_prompt}"],
            })
            result.append({
                "role": "model",
                "parts": ["Understood. I will follow these instructions."],
            })
        for m in messages:
            role = "model" if m["role"] == "assistant" else "user"
            result.append({"role": role, "parts": [m["content"]]})
        return result

    def chat(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 1500,
        temperature: float = 0.2,
    ) -> str:
        """
        Call Google Gemini with the given model_id.
        model_id comes from .env — never hardcoded in business logic.

        Example model_id values:
            gemini-3-flash-preview
            gemini-1.5-flash
        """
        genai = self._configure()
        model = genai.GenerativeModel(model_id)

        google_msgs = self._to_google_messages(messages, system_prompt)

        try:
            # Use chat history for multi-turn, then send last message
            history = google_msgs[:-1]
            last_msg = google_msgs[-1]["parts"][0] if google_msgs else ""

            chat = model.start_chat(history=history)
            response = chat.send_message(
                last_msg,
                generation_config=genai.GenerationConfig(
                    max_output_tokens=max_tokens,
                    temperature=temperature,
                ),
                request_options={"timeout": 30.0}
            )
            return response.text
        except Exception as e:
            logger.error(f"[google] model={model_id} error: {str(e)[:200]}")
            raise RuntimeError(f"Google AI error: {str(e)[:200]}") from e

    def chat_json(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 2000,
    ) -> Dict[str, Any]:
        raw = self.chat(messages, model_id, system_prompt, max_tokens)
        return self._parse_json(raw)
