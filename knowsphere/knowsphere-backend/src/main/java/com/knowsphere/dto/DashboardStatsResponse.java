package com.knowsphere.dto;

public record DashboardStatsResponse(
        long totalDocuments,
        long processedDocuments,
        long processingDocuments,
        long failedDocuments,
        long totalConversations
) {
}
