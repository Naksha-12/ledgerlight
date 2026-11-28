from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.models.schemas import IngestResponse, AuditQueryRequest, AuditQueryResponse
from app.services.pdf_parser import parse_pdf_multimodal
from app.services.vector_store import HybridVectorStore
from app.services.auditor import ComplianceAuditorService

app = FastAPI(
    title="Multi-Modal Enterprise Compliance & Contract Auditor API",
    version="1.0.0",
    description="Hybrid Search (Dense + BM25 RRF) + Multi-Modal PDF Table RAG + NLI Citation Verification",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

vector_store = HybridVectorStore()
auditor_service = ComplianceAuditorService()


@app.get("/health")
def health_check():
    return {"status": "healthy", "qdrant_collection": settings.qdrant_collection}


@app.post("/api/v1/documents/upload", response_model=IngestResponse)
async def upload_document(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported on this endpoint.")

    file_bytes = await file.read()
    doc_id, total_pages, tables_extracted, chunks = parse_pdf_multimodal(file_bytes, file.filename)

    if not chunks:
        raise HTTPException(status_code=422, detail="No extractable text or tables found in PDF.")

    indexed_count = vector_store.index_chunks(chunks)

    return IngestResponse(
        doc_id=doc_id,
        doc_title=file.filename,
        total_pages=total_pages,
        total_chunks=indexed_count,
        tables_extracted=tables_extracted,
    )


@app.post("/api/v1/audit/query", response_model=AuditQueryResponse)
async def query_compliance_auditor(request: AuditQueryRequest):
    chunks, retrieval_ms = vector_store.hybrid_search(
        doc_id=request.doc_id,
        query=request.query,
        semantic_weight=request.semantic_weight,
        top_k=request.top_k,
    )

    if not chunks:
        raise HTTPException(
            status_code=404,
            detail=f"No indexed chunks found for doc_id '{request.doc_id}'. Upload the document first.",
        )

    return auditor_service.run_audit(
        query=request.query,
        retrieved_chunks=chunks,
        retrieval_latency_ms=retrieval_ms,
    )
