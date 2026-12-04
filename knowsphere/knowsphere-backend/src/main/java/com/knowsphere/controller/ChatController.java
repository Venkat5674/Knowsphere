package com.knowsphere.controller;

import com.knowsphere.dto.ApiResponse;
import com.knowsphere.dto.ChatRequest;
import com.knowsphere.dto.ChatResponse;
import com.knowsphere.dto.MessageResponse;
import com.knowsphere.security.UserPrincipal;
import com.knowsphere.service.RagChatService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final RagChatService ragChatService;

    public ChatController(RagChatService ragChatService) {
        this.ragChatService = ragChatService;
    }

    @PostMapping("/{conversationId}/messages")
    public ResponseEntity<ApiResponse<ChatResponse>> sendMessage(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID conversationId,
            @Valid @RequestBody ChatRequest request
    ) {
        ChatResponse response = ragChatService.askQuestion(principal.getId(), conversationId, request);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @GetMapping("/{conversationId}/messages")
    public ResponseEntity<ApiResponse<List<MessageResponse>>> getMessages(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID conversationId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(ragChatService.getMessages(principal.getId(), conversationId)));
    }

    @DeleteMapping("/{conversationId}/messages")
    public ResponseEntity<ApiResponse<Void>> clearMessages(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID conversationId
    ) {
        ragChatService.clearMessages(principal.getId(), conversationId);
        return ResponseEntity.ok(ApiResponse.okMessage("Conversation messages cleared."));
    }
}
