from typing import Dict, Optional
from pydantic import BaseModel

class ModelConfig(BaseModel):
    description: str
    provider: str
    model: str
    fallback_provider: Optional[str] = None
    fallback_model: Optional[str] = None

# ────────────────────────────────────────────────────────────────────────
# MODEL REGISTRY
# ────────────────────────────────────────────────────────────────────────
# Defines which AI provider/model is used for each specific system role.
# ────────────────────────────────────────────────────────────────────────

MODEL_REGISTRY: Dict[str, ModelConfig] = {

    # ── SCAN_CHAT ─────────────────────────────────────────────
    "SCAN_CHAT": ModelConfig(
        description       = "Real-time AI chat on Scan Results page",
        provider          = "vertex",
        model             = "gemini-3-flash-preview",
        fallback_provider = "nvidia",
        fallback_model    = "meta/llama-3.3-70b-instruct",
    ),
    
    # ── AI_FIX ────────────────────────────────────────────────
    "AI_FIX": ModelConfig(
        description       = "Generate code fixes for vulnerabilities (background job)",
        provider          = "vertex",
        model             = "gemini-3-flash-preview",
        fallback_provider = "mistral",
        fallback_model    = "mistral-large-latest",
    ),

    # ── WAF_GEN ───────────────────────────────────────────────
    "WAF_GEN": ModelConfig(
        description       = "Generate WAF firewall rules for vulnerabilities",
        provider          = "vertex",
        model             = "gemini-3-flash-preview",
        fallback_provider = "mistral",
        fallback_model    = "mistral-small-latest",
    ),

    # ── IDE_FIX ───────────────────────────────────────────────
    "IDE_FIX": ModelConfig(
        description       = "Single-line code fix in the IDE editor",
        provider          = "vertex",
        model             = "gemini-3-flash-preview",
        fallback_provider = "mistral",
        fallback_model    = "codestral-latest",
    ),

    # ── IDE_CHAT ──────────────────────────────────────────────
    "IDE_CHAT": ModelConfig(
        description       = "Chat assistant inside the IDE workspace",
        provider          = "vertex",
        model             = "gemini-3-flash-preview",
        fallback_provider = "mistral",
        fallback_model    = "mistral-large-latest",
    ),

    # ── VISUAL_AUDIT ──────────────────────────────────────────
    "VISUAL_AUDIT": ModelConfig(
        description       = "AI analysis of website screenshots (visual intelligence)",
        provider          = "vertex",
        model             = "gemini-3-flash-preview",
        fallback_provider = "nvidia",
        fallback_model    = "nvidia/nemotron-3-super-120b-a12b",
    ),

    # ── PDF_SUMMARY ───────────────────────────────────────────
    "PDF_SUMMARY": ModelConfig(
        description       = "Executive summary paragraph in PDF security reports",
        provider          = "vertex",
        model             = "gemini-3-flash-preview",
        fallback_provider = "mistral",
        fallback_model    = "mistral-small-latest",
    ),
}

def get_model_config(role: str) -> ModelConfig:
    """
    Fetch the configuration for a given role.
    If the role is not found, returns a safe default to avoid crashes.
    """
    if role not in MODEL_REGISTRY:
        # Emergency fallback for unknown roles
        return ModelConfig(
            description="Unknown Role",
            provider="mistral",
            model="mistral-small-latest"
        )
    return MODEL_REGISTRY[role]
