package com.knowsphere.dto;

import com.knowsphere.entity.MessageSource;
import java.util.UUID;

public record ChatSourceDto(
        UUID documentId,
        String documentName,
        UUID chunkId,
        Integer pageNumber,
        String excerpt,
        double relevanceScore
) {
    public static ChatSourceDto from(MessageSource source) {
        return new ChatSourceDto(
                source.getDocument().getId(),
                source.getDocument().getOriginalFilename(),
                source.getChunkId(),
                source.getPageNumber(),
                source.getSourceExcerpt(),
                source.getRelevanceScore()
        );
    }
}
