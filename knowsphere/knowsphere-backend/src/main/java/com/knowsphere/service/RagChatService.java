package com.knowsphere.service;

import com.knowsphere.ai.GeminiChatService;
import com.knowsphere.ai.GeminiEmbeddingService;
import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.dto.ChatRequest;
import com.knowsphere.dto.ChatResponse;
import com.knowsphere.dto.ChatSourceDto;
import com.knowsphere.dto.MessageResponse;
import com.knowsphere.entity.Conversation;
import com.knowsphere.entity.Document;
import com.knowsphere.entity.Message;
import com.knowsphere.entity.MessageRole;
import com.knowsphere.entity.MessageSource;
import com.knowsphere.exception.ForbiddenAccessException;
import com.knowsphere.exception.ResourceNotFoundException;
import com.knowsphere.rag.RagPromptBuilder;
import com.knowsphere.rag.RetrievedChunk;
import com.knowsphere.repository.ConversationRepository;
import com.knowsphere.repository.DocumentRepository;
import com.knowsphere.repository.MessageRepository;
import com.knowsphere.repository.VectorChunkRepository;
import com.knowsphere.security.RateLimitService;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * End-to-end Retrieval-Augmented Generation chat pipeline:
 * Ownership check -> Query embedding -> pgvector similarity search -> Grounded Gemini answer -> Citation persistence.
 */
@Service
public class RagChatService {

    private static final int MAX_EXCERPT_LENGTH = 360;

    private final ConversationRepository conversationRepository;
    private final DocumentRepository documentRepository;
    private final MessageRepository messageRepository;
    private final VectorChunkRepository vectorChunkRepository;
    private final GeminiEmbeddingService embeddingService;
    private final GeminiChatService chatService;
    private final RagPromptBuilder promptBuilder;
    private final RateLimitService rateLimitService;
    private final KnowSphereProperties.RagProperties ragProperties;

    public RagChatService(
            ConversationRepository conversationRepository,
            DocumentRepository documentRepository,
            MessageRepository messageRepository,
            VectorChunkRepository vectorChunkRepository,
            GeminiEmbeddingService embeddingService,
            GeminiChatService chatService,
            RagPromptBuilder promptBuilder,
            RateLimitService rateLimitService,
            KnowSphereProperties properties
    ) {
        this.conversationRepository = conversationRepository;
        this.documentRepository = documentRepository;
        this.messageRepository = messageRepository;
        this.vectorChunkRepository = vectorChunkRepository;
        this.embeddingService = embeddingService;
        this.chatService = chatService;
        this.promptBuilder = promptBuilder;
        this.rateLimitService = rateLimitService;
        this.ragProperties = properties.rag();
    }

    @Transactional
    public ChatResponse askQuestion(UUID userId, UUID conversationId, ChatRequest request) {
        rateLimitService.assertChatAllowed(userId);

        Conversation conversation = conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found."));

        List<UUID> scopedDocumentIds = validateDocumentScope(userId, request.documentIds());
        String question = request.question().trim();

        // Update conversation title automatically on the first user question
        long existingCount = messageRepository.countByConversationId(conversationId);
        if (existingCount == 0 && "New Conversation".equals(conversation.getTitle())) {
            conversation.setTitle(deriveConversationTitle(question));
        }

        Message userMessage = new Message(conversation, MessageRole.USER, question);
        messageRepository.save(userMessage);

        float[] queryEmbedding = embeddingService.embedQuery(question);
        List<RetrievedChunk> retrievedChunks = vectorChunkRepository.findSimilarChunks(
                queryEmbedding,
                userId,
                scopedDocumentIds,
                ragProperties.similarityThreshold(),
                ragProperties.topK()
        );

        String answer;
        Message assistantMessage;

        if (retrievedChunks.isEmpty()) {
            answer = RagPromptBuilder.INSUFFICIENT_INFORMATION_RESPONSE;
            assistantMessage = messageRepository.save(new Message(conversation, MessageRole.ASSISTANT, answer));
        } else {
            String userPrompt = promptBuilder.buildUserPrompt(question, retrievedChunks);
            answer = chatService.generateGroundedAnswer(promptBuilder.getSystemInstructions(), userPrompt);

            assistantMessage = new Message(conversation, MessageRole.ASSISTANT, answer);

            List<UUID> retrievedDocIds = retrievedChunks.stream()
                    .map(RetrievedChunk::documentId)
                    .distinct()
                    .toList();
            Map<UUID, Document> docById = documentRepository.findAllByIdInAndUserId(retrievedDocIds, userId)
                    .stream()
                    .collect(Collectors.toMap(Document::getId, Function.identity()));

            for (RetrievedChunk chunk : retrievedChunks) {
                Document doc = docById.get(chunk.documentId());
                if (doc != null) {
                    MessageSource source = new MessageSource(
                            assistantMessage,
                            doc,
                            chunk.chunkId(),
                            roundScore(chunk.similarity()),
                            chunk.pageNumber(),
                            buildExcerpt(chunk.content())
                    );
                    assistantMessage.addSource(source);
                }
            }

            assistantMessage = messageRepository.save(assistantMessage);
        }

        conversation.touch();
        conversationRepository.save(conversation);

        List<ChatSourceDto> sourceDtos = assistantMessage.getSources().stream()
                .map(ChatSourceDto::from)
                .toList();

        return new ChatResponse(
                assistantMessage.getId(),
                conversation.getId(),
                conversation.getTitle(),
                assistantMessage.getContent(),
                sourceDtos,
                assistantMessage.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<MessageResponse> getMessages(UUID userId, UUID conversationId) {
        conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found."));

        return messageRepository.findAllByConversationIdOrderByCreatedAtAsc(conversationId).stream()
                .map(MessageResponse::from)
                .toList();
    }

    @Transactional
    public void clearMessages(UUID userId, UUID conversationId) {
        Conversation conversation = conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found."));

        messageRepository.deleteAllByConversationId(conversationId);
        conversation.setTitle("New Conversation");
        conversation.touch();
        conversationRepository.save(conversation);
    }

    private List<UUID> validateDocumentScope(UUID userId, List<UUID> requestedDocIds) {
        if (requestedDocIds == null || requestedDocIds.isEmpty()) {
            return List.of();
        }
        List<UUID> distinctIds = requestedDocIds.stream().distinct().toList();
        List<Document> ownedDocs = documentRepository.findAllByIdInAndUserId(distinctIds, userId);
        if (ownedDocs.size() != distinctIds.size()) {
            throw new ForbiddenAccessException("One or more selected documents do not belong to your account.");
        }
        return distinctIds;
    }

    private String deriveConversationTitle(String question) {
        String singleLine = question.replaceAll("\\s+", " ").trim();
        if (singleLine.length() <= 64) {
            return singleLine;
        }
        return singleLine.substring(0, 61).trim() + "...";
    }

    private String buildExcerpt(String content) {
        if (content == null) {
            return "";
        }
        String compact = content.replaceAll("\\s+", " ").trim();
        if (compact.length() <= MAX_EXCERPT_LENGTH) {
            return compact;
        }
        return compact.substring(0, MAX_EXCERPT_LENGTH - 3).trim() + "...";
    }

    private double roundScore(double raw) {
        double clamped = Math.max(-1.0, Math.min(1.0, raw));
        return Math.round(clamped * 10000.0) / 10000.0;
    }
}
