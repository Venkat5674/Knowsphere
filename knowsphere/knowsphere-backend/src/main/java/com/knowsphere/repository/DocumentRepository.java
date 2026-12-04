package com.knowsphere.repository;

import com.knowsphere.entity.Document;
import com.knowsphere.entity.DocumentStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DocumentRepository extends JpaRepository<Document, UUID> {

    List<Document> findAllByUserIdOrderByCreatedAtDesc(UUID userId);

    List<Document> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);

    List<Document> findAllByUserIdAndOriginalFilenameContainingIgnoreCaseOrderByCreatedAtDesc(
            UUID userId,
            String query
    );

    Optional<Document> findByIdAndUserId(UUID id, UUID userId);

    List<Document> findAllByIdInAndUserId(List<UUID> ids, UUID userId);

    long countByUserId(UUID userId);

    long countByUserIdAndStatus(UUID userId, DocumentStatus status);
}
