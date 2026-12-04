package com.knowsphere.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.knowsphere.ai.GeminiChatService;
import com.knowsphere.ai.GeminiEmbeddingService;
import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.dto.ChatRequest;
import com.knowsphere.dto.ChatResponse;
import com.knowsphere.entity.Conversation;
import com.knowsphere.entity.Document;
import com.knowsphere.entity.DocumentFileType;
import com.knowsphere.entity.DocumentStatus;
import com.knowsphere.entity.Message;
import com.knowsphere.entity.User;
import com.knowsphere.entity.UserRole;
import com.knowsphere.rag.RagPromptBuilder;
import com.knowsphere.rag.RetrievedChunk;
import com.knowsphere.repository.ConversationRepository;
import com.knowsphere.repository.DocumentRepository;
import com.knowsphere.repository.MessageRepository;
import com.knowsphere.repository.VectorChunkRepository;
import com.knowsphere.security.RateLimitService;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RagChatServiceTest {

    @Mock
    private ConversationRepository conversationRepository;
    @Mock
    private DocumentRepository documentRepository;
    @Mock
    private MessageRepository messageRepository;
    @Mock
    private VectorChunkRepository vectorChunkRepository;
    @Mock
    private GeminiEmbeddingService embeddingService;
    @Mock
    private GeminiChatService chatService;
    @Mock
    private RateLimitService rateLimitService;

    private RagChatService ragChatService;
    private UUID userId;
    private UUID conversationId;
    private User user;
    private Conversation conversation;

    @BeforeEach
    void setUp() {
        KnowSphereProperties properties = new KnowSphereProperties(
                new KnowSphereProperties.CorsProperties("http://localhost:5173"),
                new KnowSphereProperties.JwtProperties("", 3600000L, "knowsphere_token", false, "Lax"),
                new KnowSphereProperties.SupabaseProperties("", "", "documents"),
                new KnowSphereProperties.AiProperties("mock", "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-embedding-001", 768),
                new KnowSphereProperties.RagProperties(1000, 150, 5, 0.50),
                new KnowSphereProperties.UploadProperties(20, List.of("pdf", "docx"), List.of("application/pdf"))
        );

        ragChatService = new RagChatService(
                conversationRepository,
                documentRepository,
                messageRepository,
                vectorChunkRepository,
                embeddingService,
                chatService,
                new RagPromptBuilder(),
                rateLimitService,
                properties
        );

        userId = UUID.randomUUID();
        conversationId = UUID.randomUUID();
        user = new User("Sam Patel", "sam@example.com", "hash", UserRole.USER);
        user.setId(userId);
        conversation = new Conversation(user, "New Conversation");
        conversation.setId(conversationId);
    }

    @Test
    void returnsInsufficientInformationMessageWithoutCallingLlmWhenNoChunksRetrieved() {
        when(conversationRepository.findByIdAndUserId(conversationId, userId)).thenReturn(Optional.of(conversation));
        when(messageRepository.countByConversationId(conversationId)).thenReturn(0L);
        when(messageRepository.save(any(Message.class))).thenAnswer(inv -> {
            Message msg = inv.getArgument(0);
            msg.setId(UUID.randomUUID());
            return msg;
        });
        when(embeddingService.embedQuery(any())).thenReturn(new float[768]);
        when(vectorChunkRepository.findSimilarChunks(any(), eq(userId), any(), anyDouble(), anyInt()))
                .thenReturn(List.of());

        ChatResponse response = ragChatService.askQuestion(
                userId,
                conversationId,
                new ChatRequest("What is the Mars launch date?", List.of())
        );

        assertThat(response.answer()).isEqualTo(RagPromptBuilder.INSUFFICIENT_INFORMATION_RESPONSE);
        assertThat(response.sources()).isEmpty();
        verify(chatService, never()).generateGroundedAnswer(any(), any());
    }

    @Test
    void generatesGroundedAnswerAndReturnsRealCitationsWhenChunksFound() {
        UUID docId = UUID.randomUUID();
        UUID chunkId = UUID.randomUUID();
        Document doc = new Document(user, "architecture.pdf", "user/arch.pdf", DocumentFileType.PDF, 1024L, DocumentStatus.COMPLETED);
        doc.setId(docId);

        RetrievedChunk match = new RetrievedChunk(
                chunkId,
                docId,
                "architecture.pdf",
                0,
                4,
                "KnowSphere uses 768-dimension embeddings stored in Supabase pgvector.",
                0.91
        );

        when(conversationRepository.findByIdAndUserId(conversationId, userId)).thenReturn(Optional.of(conversation));
        when(messageRepository.countByConversationId(conversationId)).thenReturn(0L);
        when(messageRepository.save(any(Message.class))).thenAnswer(inv -> {
            Message msg = inv.getArgument(0);
            msg.setId(UUID.randomUUID());
            return msg;
        });
        when(embeddingService.embedQuery(any())).thenReturn(new float[768]);
        when(vectorChunkRepository.findSimilarChunks(any(), eq(userId), any(), anyDouble(), anyInt()))
                .thenReturn(List.of(match));
        when(documentRepository.findAllByIdInAndUserId(List.of(docId), userId)).thenReturn(List.of(doc));
        when(chatService.generateGroundedAnswer(any(), any()))
                .thenReturn("KnowSphere stores 768-dimension embeddings in Supabase pgvector [architecture.pdf, Page 4].");

        ChatResponse response = ragChatService.askQuestion(
                userId,
                conversationId,
                new ChatRequest("How are embeddings stored?", List.of())
        );

        assertThat(response.answer()).contains("768-dimension");
        assertThat(response.sources()).hasSize(1);
        assertThat(response.sources().getFirst().documentName()).isEqualTo("architecture.pdf");
        assertThat(response.sources().getFirst().pageNumber()).isEqualTo(4);
        assertThat(response.sources().getFirst().relevanceScore()).isEqualTo(0.91);
    }
}
