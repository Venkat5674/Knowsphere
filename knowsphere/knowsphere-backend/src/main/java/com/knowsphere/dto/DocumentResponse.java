package com.knowsphere.dto;

import com.knowsphere.entity.Document;
import com.knowsphere.entity.DocumentFileType;
import com.knowsphere.entity.DocumentStatus;
import java.time.Instant;
import java.util.UUID;

public record DocumentResponse(
        UUID id,
        String originalFilename,
        DocumentFileType fileType,
        long fileSize,
        DocumentStatus status,
        int totalChunks,
        String processingError,
        Instant createdAt,
        Instant updatedAt
) {
    public static DocumentResponse from(Document doc) {
        return new DocumentResponse(
                doc.getId(),
                doc.getOriginalFilename(),
                doc.getFileType(),
                doc.getFileSize(),
                doc.getStatus(),
                doc.getTotalChunks(),
                doc.getProcessingError(),
                doc.getCreatedAt(),
                doc.getUpdatedAt()
        );
    }
}
