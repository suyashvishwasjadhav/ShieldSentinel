"""
Vertex AI Provider
──────────────────
Docs: https://cloud.google.com/vertex-ai/docs
SDK:  google-cloud-aiplatform
Auth: Application Default Credentials (ADC) or IAM
"""
import os
import logging
import json
from typing import List, Dict, Any, Optional

from .base import BaseProvider

logger = logging.getLogger(__name__)


class VertexAIProvider(BaseProvider):
    provider_name = "vertex"

    def _configure(self):
        import vertexai  # type: ignore
        from vertexai.generative_models import GenerativeModel, GenerationConfig  # type: ignore
        
        project = os.getenv("GCP_PROJECT_ID")
        location = os.getenv("GCP_REGION", "us-central1")
        
        # Initialize vertexai (uses ADC automatically)
        vertexai.init(project=project, location=location)
        return GenerativeModel, GenerationConfig

    def _to_vertex_messages(
        self,
        messages: List[Dict[str, str]],
        system_prompt: Optional[str],
    ):
        """
        Convert OpenAI-style messages to Vertex format.
        Vertex uses Content objects with roles 'user' and 'model'.
        """
        from vertexai.generative_models import Content, Part  # type: ignore
        
        result = []
        # System prompt handled separately in GenerativeModel(system_instruction=...)
        for m in messages:
            role = "model" if m["role"] == "assistant" else "user"
            result.append(Content(role=role, parts=[Part.from_text(m["content"])]))
        return result

    def chat(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 2048,
        temperature: float = 0.2,
    ) -> str:
        """
        Call Vertex AI Gemini.
        """
        GenerativeModel, GenerationConfig = self._configure()
        
        # Vertex handles system_instruction at model initialization
        model = GenerativeModel(
            model_id,
            system_instruction=[system_prompt] if system_prompt else None
        )

        vertex_msgs = self._to_vertex_messages(messages, None)

        try:
            # History is everything except the last message
            history = vertex_msgs[:-1] if len(vertex_msgs) > 1 else []
            last_msg = vertex_msgs[-1] if vertex_msgs else None

            chat = model.start_chat(history=history)
            
            response = chat.send_message(
                last_msg,
                generation_config=GenerationConfig(
                    max_output_tokens=max_tokens,
                    temperature=temperature,
                ),
            )
            return response.text
        except Exception as e:
            logger.error(f"[vertex] model={model_id} error: {str(e)[:200]}")
            raise RuntimeError(f"Vertex AI error: {str(e)[:200]}") from e

    def chat_json(
        self,
        messages: List[Dict[str, str]],
        model_id: str,
        system_prompt: Optional[str] = None,
        max_tokens: int = 3000,
    ) -> Dict[str, Any]:
        """
        Vertex Gemini 3.1 supports response_mime_type="application/json".
        """
        GenerativeModel, GenerationConfig = self._configure()
        
        model = GenerativeModel(
            model_id,
            system_instruction=[system_prompt] if system_prompt else None
        )
        
        vertex_msgs = self._to_vertex_messages(messages, None)
        
        try:
            history = vertex_msgs[:-1] if len(vertex_msgs) > 1 else []
            last_msg = vertex_msgs[-1] if vertex_msgs else None

            chat = model.start_chat(history=history)
            
            response = chat.send_message(
                last_msg,
                generation_config=GenerationConfig(
                    max_output_tokens=max_tokens,
                    temperature=0.1,
                    response_mime_type="application/json"
                ),
            )
            return self._parse_json(response.text)
        except Exception as e:
            # Fallback to standard chat and manual parsing if JSON mode fails
            logger.warning(f"[vertex] JSON mode failed, falling back to manual parse: {e}")
            raw = self.chat(messages, model_id, system_prompt, max_tokens)
            return self._parse_json(raw)
