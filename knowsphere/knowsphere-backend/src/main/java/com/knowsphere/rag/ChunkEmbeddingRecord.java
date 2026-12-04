package com.knowsphere.rag;

import java.util.UUID;

public record ChunkEmbeddingRecord(
        UUID documentId,
        UUID userId,
        int chunkIndex,
        String content,
        Integer pageNumber,
        float[] embedding
) {
}
