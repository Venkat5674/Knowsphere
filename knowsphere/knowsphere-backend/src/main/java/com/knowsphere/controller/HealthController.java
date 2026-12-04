package com.knowsphere.controller;

import com.knowsphere.dto.ApiResponse;
import com.knowsphere.dto.HealthResponse;
import com.knowsphere.service.HealthService;
import java.time.Instant;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final HealthService healthService;

    public HealthController(HealthService healthService) {
        this.healthService = healthService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<HealthResponse>> health() {
        HealthResponse health = healthService.getSystemHealth();
        HttpStatus status = "UP".equals(health.status()) ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
        return ResponseEntity.status(status).body(ApiResponse.ok("Health status retrieved", health));
    }

    @GetMapping("/live")
    public ResponseEntity<ApiResponse<Map<String, Object>>> liveness() {
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "status", "ALIVE",
                "service", "knowsphere-backend",
                "timestamp", Instant.now()
        )));
    }

    @GetMapping("/ready")
    public ResponseEntity<ApiResponse<Map<String, Object>>> readiness() {
        boolean ready = healthService.isReady();
        HttpStatus status = ready ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
        return ResponseEntity.status(status).body(ApiResponse.ok(Map.of(
                "status", ready ? "READY" : "NOT_READY",
                "databaseAndVectorReady", ready,
                "timestamp", Instant.now()
        )));
    }
}
