package com.knowsphere.repository;

import com.knowsphere.entity.MessageSource;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageSourceRepository extends JpaRepository<MessageSource, UUID> {

    List<MessageSource> findAllByMessageIdOrderByRelevanceScoreDesc(UUID messageId);
}
