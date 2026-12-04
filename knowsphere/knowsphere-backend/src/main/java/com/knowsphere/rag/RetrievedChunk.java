package com.knowsphere.rag;

import java.util.UUID;

public record RetrievedChunk(
        UUID chunkId,
        UUID documentId,
        String documentName,
        int chunkIndex,
        Integer pageNumber,
        String content,
        double similarity
) {
}
