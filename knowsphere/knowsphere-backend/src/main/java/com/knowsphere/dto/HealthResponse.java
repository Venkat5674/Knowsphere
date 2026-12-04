package com.knowsphere.dto;

import java.time.Instant;
import java.util.Map;

public record HealthResponse(
        String service,
        String status,
        Instant timestamp,
        DatabaseHealth database,
        Map<String, Boolean> integrationsConfigured
) {
    public record DatabaseHealth(
            boolean reachable,
            boolean pgvectorEnabled,
            String pgvectorVersion
    ) {
    }
}
