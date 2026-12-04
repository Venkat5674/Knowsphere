package com.knowsphere.controller;

import com.knowsphere.dto.ApiResponse;
import com.knowsphere.dto.ConversationResponse;
import com.knowsphere.dto.DashboardStatsResponse;
import com.knowsphere.dto.DocumentResponse;
import com.knowsphere.security.UserPrincipal;
import com.knowsphere.service.DashboardService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> stats(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getStats(principal.getId())));
    }

    @GetMapping("/recent-documents")
    public ResponseEntity<ApiResponse<List<DocumentResponse>>> recentDocuments(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "5") int limit
    ) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getRecentDocuments(principal.getId(), limit)));
    }

    @GetMapping("/recent-conversations")
    public ResponseEntity<ApiResponse<List<ConversationResponse>>> recentConversations(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "5") int limit
    ) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getRecentConversations(principal.getId(), limit)));
    }
}
