package com.knowsphere.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.knowsphere.dto.LoginRequest;
import com.knowsphere.dto.RegisterRequest;
import com.knowsphere.dto.UserResponse;
import com.knowsphere.entity.UserRole;
import com.knowsphere.security.JwtAuthenticationFilter;
import com.knowsphere.security.JwtService;
import com.knowsphere.service.AuthService;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @Test
    void registerCreatesUserAndSetsHttpOnlyCookie() throws Exception {
        UserResponse user = new UserResponse(
                UUID.randomUUID(),
                "Maya Chen",
                "maya@knowsphere.dev",
                UserRole.USER,
                Instant.now()
        );
        when(authService.register(any(RegisterRequest.class)))
                .thenReturn(new AuthService.AuthResult(user, "jwt-token-value"));
        when(jwtService.buildAuthCookie("jwt-token-value"))
                .thenReturn(ResponseCookie.from("knowsphere_token", "jwt-token-value").httpOnly(true).path("/").build());

        RegisterRequest request = new RegisterRequest("Maya Chen", "maya@knowsphere.dev", "StrongPass123!");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().exists(HttpHeaders.SET_COOKIE))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value("maya@knowsphere.dev"));
    }

    @Test
    void loginRejectsInvalidPayloadWithValidationError() throws Exception {
        LoginRequest invalid = new LoginRequest("not-an-email", "");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.email").exists());
    }
}
