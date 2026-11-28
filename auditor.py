import json
import time
from typing import List
from google import genai
from google.genai import types
from pydantic import BaseModel
from app.config import settings
from app.models.schemas import (
    CitationItem,
    DocumentChunk,
    RiskFlag,
    TelemetryMetrics,
    AuditQueryResponse,
)


class _GeminiAuditOutput(BaseModel):
    answer: str
    citations: List[CitationItem]
    risk_flags: List[RiskFlag]
    grounding_confidence: float


class ComplianceAuditorService:
    # Pricing per 1M tokens (USD) for FinOps telemetry
    INPUT_COST_PER_M = 0.15
    OUTPUT_COST_PER_M = 0.60

    def __init__(self):
        self.client = genai.Client(api_key=settings.gemini_api_key)

    def run_audit(
        self,
        query: str,
        retrieved_chunks: List[DocumentChunk],
        retrieval_latency_ms: float,
    ) -> AuditQueryResponse:
        t0 = time.perf_counter()

        context_blocks = []
        for ch in retrieved_chunks:
            context_blocks.append(
                f"--- [Page {ch.page_number} | Type: {ch.chunk_type.upper()} | Section: {ch.section_title}] ---\n{ch.content}"
            )
        formatted_context = "\n\n".join(context_blocks)

        system_instruction = (
            "You are an Enterprise Legal, Financial, and ESG Compliance Auditor. "
            "Answer the user's question strictly using the provided document excerpts. "
            "Every factual claim MUST include inline [Page X] citations. "
            "Extract verbatim supporting quotes into `citations` with an NLI `entailment_score` (0.0 to 1.0). "
            "Identify any contractual, financial, or regulatory compliance risks in `risk_flags` with severity HIGH, MEDIUM, or LOW."
        )

        prompt = f"DOCUMENT EXCERPTS:\n{formatted_context}\n\nAUDIT QUESTION:\n{query}"

        response = self.client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=_GeminiAuditOutput,
                temperature=0.1,
            ),
        )

        gen_latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        parsed = _GeminiAuditOutput.model_validate_json(response.text)

        usage = response.usage_metadata
        prompt_tokens = getattr(usage, "prompt_token_count", 0) or 0
        completion_tokens = getattr(usage, "candidates_token_count", 0) or 0
        total_tokens = prompt_tokens + completion_tokens
        cost_usd = round(
            (prompt_tokens / 1_000_000) * self.INPUT_COST_PER_M
            + (completion_tokens / 1_000_000) * self.OUTPUT_COST_PER_M,
            6,
        )

        telemetry = TelemetryMetrics(
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=total_tokens,
            estimated_cost_usd=cost_usd,
            retrieval_latency_ms=retrieval_latency_ms,
            generation_latency_ms=gen_latency_ms,
            grounding_confidence=parsed.grounding_confidence,
        )

        return AuditQueryResponse(
            answer=parsed.answer,
            citations=parsed.citations,
            risk_flags=parsed.risk_flags,
            retrieved_chunks=retrieved_chunks,
            telemetry=telemetry,
        )
