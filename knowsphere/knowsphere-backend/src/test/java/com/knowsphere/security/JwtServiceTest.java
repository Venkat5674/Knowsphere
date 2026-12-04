package com.knowsphere.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.entity.UserRole;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseCookie;

class JwtServiceTest {

    private KnowSphereProperties buildProperties() {
        return new KnowSphereProperties(
                new KnowSphereProperties.CorsProperties("http://localhost:5173"),
                new KnowSphereProperties.JwtProperties(
                        "test-signing-key-with-more-than-thirty-two-characters-12345",
                        3600000L,
                        "knowsphere_token",
                        false,
                        "Lax"
                ),
                new KnowSphereProperties.SupabaseProperties("", "", "documents"),
                new KnowSphereProperties.AiProperties("", "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-embedding-001", 768),
                new KnowSphereProperties.RagProperties(1000, 150, 5, 0.50),
                new KnowSphereProperties.UploadProperties(20, List.of("pdf", "docx"), List.of("application/pdf"))
        );
    }

    @Test
    void generatesAndValidatesTokenForPrincipal() {
        JwtService jwtService = new JwtService(buildProperties());
        UUID userId = UUID.randomUUID();
        UserPrincipal principal = new UserPrincipal(userId, "Alex Rivera", "alex@example.com", "hash", UserRole.USER);

        String token = jwtService.generateToken(principal);
        Optional<UUID> parsedId = jwtService.extractUserId(token);

        assertThat(parsedId).isPresent().contains(userId);
    }

    @Test
    void rejectsTamperedToken() {
        JwtService jwtService = new JwtService(buildProperties());
        assertThat(jwtService.extractUserId("invalid.jwt.token")).isEmpty();
    }

    @Test
    void buildsHttpOnlyAuthCookie() {
        JwtService jwtService = new JwtService(buildProperties());
        ResponseCookie cookie = jwtService.buildAuthCookie("sample-token");

        assertThat(cookie.isHttpOnly()).isTrue();
        assertThat(cookie.getName()).isEqualTo("knowsphere_token");
        assertThat(cookie.getPath()).isEqualTo("/");
    }
}
