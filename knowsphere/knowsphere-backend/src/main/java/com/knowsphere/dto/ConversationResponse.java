package com.knowsphere.dto;

import com.knowsphere.entity.Conversation;
import java.time.Instant;
import java.util.UUID;

public record ConversationResponse(
        UUID id,
        String title,
        long messageCount,
        Instant createdAt,
        Instant updatedAt
) {
    public static ConversationResponse from(Conversation conversation, long messageCount) {
        return new ConversationResponse(
                conversation.getId(),
                conversation.getTitle(),
                messageCount,
                conversation.getCreatedAt(),
                conversation.getUpdatedAt()
        );
    }
}
