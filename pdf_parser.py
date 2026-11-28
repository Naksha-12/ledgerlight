import io
import uuid
import fitz  # PyMuPDF
import pdfplumber
from typing import List, Tuple
from app.models.schemas import DocumentChunk


def _table_to_markdown(table: List[List[str | None]]) -> str:
    cleaned = [[(cell or "").replace("\n", " ").strip() for cell in row] for row in table if any(row)]
    if not cleaned:
        return ""
    header = "| " + " | ".join(cleaned[0]) + " |"
    separator = "| " + " | ".join(["---"] * len(cleaned[0])) + " |"
    rows = ["| " + " | ".join(r) + " |" for r in cleaned[1:]]
    return "\n".join([header, separator] + rows)


def parse_pdf_multimodal(file_bytes: bytes, doc_title: str) -> Tuple[str, int, int, List[DocumentChunk]]:
    """
    Extracts page-accurate prose chunks and structured Markdown tables from multi-page PDFs.
    Returns (doc_id, total_pages, tables_extracted, chunks).
    """
    doc_id = f"doc_{uuid.uuid4().hex[:10]}"
    chunks: List[DocumentChunk] = []
    tables_extracted = 0

    fitz_doc = fitz.open(stream=file_bytes, filetype="pdf")
    total_pages = len(fitz_doc)

    with pdfplumber.open(io.BytesIO(file_bytes)) as plumber_pdf:
        for page_idx in range(total_pages):
            page_num = page_idx + 1
            fitz_page = fitz_doc[page_idx]
            raw_text = fitz_page.get_text("text").strip()

            lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
            section_title = lines[0][:90] if lines else f"Page {page_num}"

            # Split prose into overlapping 900-char chunks preserving exact page_number
            if raw_text:
                step = 750
                size = 950
                for start in range(0, len(raw_text), step):
                    segment = raw_text[start : start + size].strip()
                    if len(segment) < 40 and start > 0:
                        continue
                    chunks.append(
                        DocumentChunk(
                            chunk_id=f"{doc_id}_p{page_num}_c{len(chunks)}",
                            doc_id=doc_id,
                            doc_title=doc_title,
                            page_number=page_num,
                            section_title=section_title,
                            chunk_type="prose",
                            content=segment,
                        )
                    )

            # Extract structured tables via pdfplumber
            plumber_page = plumber_pdf.pages[page_idx]
            extracted_tables = plumber_page.extract_tables() or []
            for t_idx, tbl in enumerate(extracted_tables):
                md_table = _table_to_markdown(tbl)
                if md_table:
                    tables_extracted += 1
                    chunks.append(
                        DocumentChunk(
                            chunk_id=f"{doc_id}_p{page_num}_tbl{t_idx}",
                            doc_id=doc_id,
                            doc_title=doc_title,
                            page_number=page_num,
                            section_title=f"{section_title} (Extracted Table {t_idx + 1})",
                            chunk_type="table",
                            content=f"[STRUCTURED TABLE - PAGE {page_num}]\n{md_table}",
                        )
                    )

    fitz_doc.close()
    return doc_id, total_pages, tables_extracted, chunks
