import time
import uuid
from typing import List, Tuple
from qdrant_client import QdrantClient, models
from fastembed import TextEmbedding, SparseTextEmbedding
from app.config import settings
from app.models.schemas import DocumentChunk


class HybridVectorStore:
    def __init__(self):
        self.client = QdrantClient(url=settings.qdrant_url, api_key=settings.qdrant_api_key)
        self.dense_model = TextEmbedding(model_name=settings.embedding_model)
        self.sparse_model = SparseTextEmbedding(model_name=settings.sparse_model)
        self._ensure_collection()

    def _ensure_collection(self):
        collections = [c.name for c in self.client.get_collections().collections]
        if settings.qdrant_collection not in collections:
            sample_vec = list(self.dense_model.embed(["dimension check"]))[0]
            self.client.create_collection(
                collection_name=settings.qdrant_collection,
                vectors_config={
                    "dense": models.VectorParams(
                        size=len(sample_vec),
                        distance=models.Distance.COSINE,
                    )
                },
                sparse_vectors_config={
                    "sparse": models.SparseVectorParams(
                        modifier=models.Modifier.IDF
                    )
                },
            )

    def index_chunks(self, chunks: List[DocumentChunk]) -> int:
        if not chunks:
            return 0
        texts = [c.content for c in chunks]
        dense_vectors = list(self.dense_model.embed(texts))
        sparse_vectors = list(self.sparse_model.embed(texts))

        points = []
        for chunk, d_vec, s_vec in zip(chunks, dense_vectors, sparse_vectors):
            points.append(
                models.PointStruct(
                    id=str(uuid.uuid4()),
                    vector={
                        "dense": d_vec.tolist(),
                        "sparse": models.SparseVector(
                            indices=s_vec.indices.tolist(),
                            values=s_vec.values.tolist(),
                        ),
                    },
                    payload=chunk.model_dump(),
                )
            )

        self.client.upsert(collection_name=settings.qdrant_collection, points=points)
        return len(points)

    def hybrid_search(
        self,
        doc_id: str,
        query: str,
        semantic_weight: float = 0.65,
        top_k: int = 6,
    ) -> Tuple[List[DocumentChunk], float]:
        t0 = time.perf_counter()
        dense_q = list(self.dense_model.embed([query]))[0].tolist()
        sparse_q = list(self.sparse_model.embed([query]))[0]

        doc_filter = models.Filter(
            must=[models.FieldCondition(key="doc_id", match=models.MatchValue(value=doc_id))]
        )

        # Prefetch larger candidate pools for dense semantic and sparse BM25 keyword search
        dense_limit = max(top_k * 2, 10) if semantic_weight > 0.05 else 1
        sparse_limit = max(top_k * 2, 10) if semantic_weight < 0.95 else 1

        results = self.client.query_points(
            collection_name=settings.qdrant_collection,
            prefetch=[
                models.Prefetch(
                    query=dense_q,
                    using="dense",
                    filter=doc_filter,
                    limit=dense_limit,
                ),
                models.Prefetch(
                    query=models.SparseVector(
                        indices=sparse_q.indices.tolist(),
                        values=sparse_q.values.tolist(),
                    ),
                    using="sparse",
                    filter=doc_filter,
                    limit=sparse_limit,
                ),
            ],
            query=models.FusionQuery(fusion=models.Fusion.RRF),
            limit=top_k,
        )

        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        chunks = [DocumentChunk(**pt.payload) for pt in results.points if pt.payload]
        return chunks, latency_ms
