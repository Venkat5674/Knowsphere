package com.knowsphere.service;

import com.knowsphere.dto.ConversationResponse;
import com.knowsphere.dto.CreateConversationRequest;
import com.knowsphere.entity.Conversation;
import com.knowsphere.entity.User;
import com.knowsphere.exception.ResourceNotFoundException;
import com.knowsphere.repository.ConversationRepository;
import com.knowsphere.repository.MessageRepository;
import com.knowsphere.repository.UserRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConversationService {

    private static final String DEFAULT_TITLE = "New Conversation";

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;

    public ConversationService(
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            UserRepository userRepository
    ) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ConversationResponse createConversation(UUID userId, CreateConversationRequest request) {
        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user account not found."));

        String title = (request != null && request.title() != null && !request.title().isBlank())
                ? request.title().trim()
                : DEFAULT_TITLE;

        Conversation conversation = conversationRepository.save(new Conversation(owner, title));
        return ConversationResponse.from(conversation, 0L);
    }

    @Transactional(readOnly = true)
    public List<ConversationResponse> listConversations(UUID userId) {
        return conversationRepository.findAllByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(c -> ConversationResponse.from(c, messageRepository.countByConversationId(c.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public ConversationResponse getConversation(UUID userId, UUID conversationId) {
        Conversation conversation = conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found."));
        long count = messageRepository.countByConversationId(conversation.getId());
        return ConversationResponse.from(conversation, count);
    }

    @Transactional
    public void deleteConversation(UUID userId, UUID conversationId) {
        Conversation conversation = conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found."));
        conversationRepository.delete(conversation);
    }
}
