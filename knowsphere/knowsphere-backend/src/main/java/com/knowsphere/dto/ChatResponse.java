package com.knowsphere.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ChatResponse(
        UUID messageId,
        UUID conversationId,
        String conversationTitle,
        String answer,
        List<ChatSourceDto> sources,
        Instant createdAt
) {
}
