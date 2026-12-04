package com.knowsphere.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.knowsphere.dto.HealthResponse;
import com.knowsphere.security.JwtAuthenticationFilter;
import com.knowsphere.service.HealthService;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(HealthController.class)
@AutoConfigureMockMvc(addFilters = false)
class HealthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private HealthService healthService;

    @MockitoBean
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @Test
    void livenessEndpointReturnsAlive() throws Exception {
        mockMvc.perform(get("/api/health/live"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("ALIVE"));
    }

    @Test
    void healthEndpointReturnsUpWhenDatabaseAndPgvectorAreReady() throws Exception {
        HealthResponse response = new HealthResponse(
                "knowsphere-backend",
                "UP",
                Instant.now(),
                new HealthResponse.DatabaseHealth(true, true, "0.8.0"),
                Map.of("geminiApi", true, "supabaseStorage", true, "jwtSecurity", true)
        );
        when(healthService.getSystemHealth()).thenReturn(response);

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("UP"))
                .andExpect(jsonPath("$.data.database.pgvectorEnabled").value(true));
    }

    @Test
    void healthEndpointReturnsServiceUnavailableWhenDegraded() throws Exception {
        HealthResponse response = new HealthResponse(
                "knowsphere-backend",
                "DEGRADED",
                Instant.now(),
                new HealthResponse.DatabaseHealth(false, false, null),
                Map.of("geminiApi", false, "supabaseStorage", false, "jwtSecurity", false)
        );
        when(healthService.getSystemHealth()).thenReturn(response);

        mockMvc.perform(get("/api/health"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.data.status").value("DEGRADED"));
    }
}
