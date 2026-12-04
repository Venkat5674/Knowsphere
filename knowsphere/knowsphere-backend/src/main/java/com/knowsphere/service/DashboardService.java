package com.knowsphere.service;

import com.knowsphere.dto.ConversationResponse;
import com.knowsphere.dto.DashboardStatsResponse;
import com.knowsphere.dto.DocumentResponse;
import com.knowsphere.entity.DocumentStatus;
import com.knowsphere.repository.ConversationRepository;
import com.knowsphere.repository.DocumentRepository;
import com.knowsphere.repository.MessageRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private final DocumentRepository documentRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;

    public DashboardService(
            DocumentRepository documentRepository,
            ConversationRepository conversationRepository,
            MessageRepository messageRepository
    ) {
        this.documentRepository = documentRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStatsResponse getStats(UUID userId) {
        long totalDocs = documentRepository.countByUserId(userId);
        long processedDocs = documentRepository.countByUserIdAndStatus(userId, DocumentStatus.COMPLETED);
        long processingDocs = documentRepository.countByUserIdAndStatus(userId, DocumentStatus.PROCESSING)
                + documentRepository.countByUserIdAndStatus(userId, DocumentStatus.UPLOADED);
        long failedDocs = documentRepository.countByUserIdAndStatus(userId, DocumentStatus.FAILED);
        long totalConversations = conversationRepository.countByUserId(userId);

        return new DashboardStatsResponse(
                totalDocs,
                processedDocs,
                processingDocs,
                failedDocs,
                totalConversations
        );
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> getRecentDocuments(UUID userId, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 20));
        return documentRepository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(0, safeLimit))
                .stream()
                .map(DocumentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ConversationResponse> getRecentConversations(UUID userId, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 20));
        return conversationRepository.findByUserIdOrderByUpdatedAtDesc(userId, PageRequest.of(0, safeLimit))
                .stream()
                .map(c -> ConversationResponse.from(c, messageRepository.countByConversationId(c.getId())))
                .toList();
    }
}
