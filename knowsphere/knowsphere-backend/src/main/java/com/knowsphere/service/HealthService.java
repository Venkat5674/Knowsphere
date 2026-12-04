package com.knowsphere.service;

import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.dto.HealthResponse;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class HealthService {

    private static final Logger log = LoggerFactory.getLogger(HealthService.class);

    private final JdbcTemplate jdbcTemplate;
    private final KnowSphereProperties properties;

    public HealthService(JdbcTemplate jdbcTemplate, KnowSphereProperties properties) {
        this.jdbcTemplate = jdbcTemplate;
        this.properties = properties;
    }

    public HealthResponse getSystemHealth() {
        HealthResponse.DatabaseHealth dbHealth = inspectDatabase();

        Map<String, Boolean> integrations = new LinkedHashMap<>();
        integrations.put("geminiApi", properties.ai().isConfigured());
        integrations.put("supabaseStorage", properties.supabase().isStorageConfigured());
        integrations.put("jwtSecurity", properties.jwt().isConfigured());

        boolean ready = dbHealth.reachable() && dbHealth.pgvectorEnabled();
        String status = ready ? "UP" : "DEGRADED";

        return new HealthResponse(
                "knowsphere-backend",
                status,
                Instant.now(),
                dbHealth,
                integrations
        );
    }

    public boolean isReady() {
        HealthResponse.DatabaseHealth dbHealth = inspectDatabase();
        return dbHealth.reachable() && dbHealth.pgvectorEnabled();
    }

    private HealthResponse.DatabaseHealth inspectDatabase() {
        try {
            Integer ping = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            boolean reachable = Integer.valueOf(1).equals(ping);
            if (!reachable) {
                return new HealthResponse.DatabaseHealth(false, false, null);
            }

            List<String> versions = jdbcTemplate.queryForList(
                    "SELECT extversion FROM pg_extension WHERE extname = ?",
                    String.class,
                    "vector"
            );
            boolean pgvectorEnabled = !versions.isEmpty();
            String pgvectorVersion = pgvectorEnabled ? versions.getFirst() : null;

            return new HealthResponse.DatabaseHealth(true, pgvectorEnabled, pgvectorVersion);
        } catch (Exception ex) {
            log.warn("Database health check failed: {}", ex.getMessage());
            return new HealthResponse.DatabaseHealth(false, false, null);
        }
    }
}
