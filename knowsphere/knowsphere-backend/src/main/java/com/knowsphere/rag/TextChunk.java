package com.knowsphere.rag;

public record TextChunk(
        int chunkIndex,
        Integer pageNumber,
        String content
) {
}
