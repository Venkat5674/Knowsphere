package com.knowsphere.repository;

import com.knowsphere.entity.Message;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<Message, UUID> {

    @EntityGraph(attributePaths = {"sources", "sources.document"})
    List<Message> findAllByConversationIdOrderByCreatedAtAsc(UUID conversationId);

    long countByConversationId(UUID conversationId);

    void deleteAllByConversationId(UUID conversationId);
}
