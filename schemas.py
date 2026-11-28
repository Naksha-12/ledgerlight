from pydantic import BaseModel, Field
from typing import List, Optional, Literal


class DocumentChunk(BaseModel):
    chunk_id: str
    doc_id: str
    doc_title: str
    page_number: int
    section_title: str
    chunk_type: Literal["prose", "table"] = "prose"
    content: str


class IngestResponse(BaseModel):
    doc_id: str
    doc_title: str
    total_pages: int
    total_chunks: int
    tables_extracted: int
    status: str = "indexed"


class AuditQueryRequest(BaseModel):
    doc_id: str
    query: str
    semantic_weight: float = Field(default=0.65, ge=0.0, le=1.0)
    top_k: int = Field(default=6, ge=1, le=20)
    use_reranker: bool = True


class CitationItem(BaseModel):
    page: int
    quote: str
    section: str
    entailment_score: float


class RiskFlag(BaseModel):
    severity: Literal["HIGH", "MEDIUM", "LOW"]
    title: str
    page: int
    clause_excerpt: str
    remediation: str


class TelemetryMetrics(BaseModel):
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    estimated_cost_usd: float
    retrieval_latency_ms: float
    generation_latency_ms: float
    grounding_confidence: float


class AuditQueryResponse(BaseModel):
    answer: str
    citations: List[CitationItem]
    risk_flags: List[RiskFlag]
    retrieved_chunks: List[DocumentChunk]
    telemetry: TelemetryMetrics
