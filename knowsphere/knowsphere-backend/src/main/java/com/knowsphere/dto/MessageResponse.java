package com.knowsphere.dto;

import com.knowsphere.entity.Message;
import com.knowsphere.entity.MessageRole;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record MessageResponse(
        UUID id,
        MessageRole role,
        String content,
        List<ChatSourceDto> sources,
        Instant createdAt
) {
    public static MessageResponse from(Message message) {
        List<ChatSourceDto> citations = message.getSources() == null
                ? List.of()
                : message.getSources().stream().map(ChatSourceDto::from).toList();
        return new MessageResponse(
                message.getId(),
                message.getRole(),
                message.getContent(),
                citations,
                message.getCreatedAt()
        );
    }
}
