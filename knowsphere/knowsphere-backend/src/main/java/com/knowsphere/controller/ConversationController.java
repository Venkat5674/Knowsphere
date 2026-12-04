package com.knowsphere.controller;

import com.knowsphere.dto.ApiResponse;
import com.knowsphere.dto.ConversationResponse;
import com.knowsphere.dto.CreateConversationRequest;
import com.knowsphere.security.UserPrincipal;
import com.knowsphere.service.ConversationService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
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
@RequestMapping("/api/conversations")
public class ConversationController {

    private final ConversationService conversationService;

    public ConversationController(ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ConversationResponse>> create(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody(required = false) CreateConversationRequest request
    ) {
        ConversationResponse created = conversationService.createConversation(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Conversation created.", created));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ConversationResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(conversationService.listConversations(principal.getId())));
    }

    @GetMapping("/{conversationId}")
    public ResponseEntity<ApiResponse<ConversationResponse>> get(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID conversationId
    ) {
        return ResponseEntity.ok(
                ApiResponse.ok(conversationService.getConversation(principal.getId(), conversationId))
        );
    }

    @DeleteMapping("/{conversationId}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID conversationId
    ) {
        conversationService.deleteConversation(principal.getId(), conversationId);
        return ResponseEntity.ok(ApiResponse.okMessage("Conversation deleted."));
    }
}
