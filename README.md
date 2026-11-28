# Multi-Modal Enterprise Compliance & Contract Auditor — Backend

Production-ready FastAPI backend implementing **Multi-Modal PDF Table Extraction**, **Qdrant Hybrid Search (Dense + BM25 Sparse with RRF)**, **Automated Risk Flagging**, **NLI Citation Grounding Verification**, and **FinOps Token Telemetry**.

## Architecture
1. **Multi-Modal PDF Ingestion (`app/services/pdf_parser.py`)**: Extracts page-level prose via `PyMuPDF` and structured financial/legal tables via `pdfplumber` converted into Markdown tables with exact `page_number` metadata.
2. **Hybrid Vector Store (`app/services/vector_store.py`)**: Uses `Qdrant` named vectors (`dense` via FastEmbed BGE + `sparse` via BM25) fused via Reciprocal Rank Fusion (RRF) with configurable alpha weighting.
3. **Gemini Compliance Auditor & NLI Verifier (`app/services/auditor.py`)**: Uses `google-genai` structured JSON output for `[Page X]` citations, severity-classified risk flags, NLI entailment verification, and real-time token/cost telemetry.

## Quick Start
```bash
cp .env.example .env
# Add your GEMINI_API_KEY in .env
docker-compose up --build
```
API docs available at `http://localhost:8000/docs`.
