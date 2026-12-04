package com.knowsphere.security;

import com.knowsphere.config.KnowSphereProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    private final KnowSphereProperties.JwtProperties jwtProperties;
    private final SecretKey signingKey;

    public JwtService(KnowSphereProperties properties) {
        this.jwtProperties = properties.jwt();
        this.signingKey = initializeSigningKey(jwtProperties.secret());
    }

    public String generateToken(UserPrincipal principal) {
        Instant now = Instant.now();
        Instant expiry = now.plusMillis(jwtProperties.expirationMs());

        return Jwts.builder()
                .subject(principal.getId().toString())
                .claim("email", principal.getEmail())
                .claim("role", principal.getRole().name())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(signingKey)
                .compact();
    }

    public Optional<UUID> extractUserId(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return Optional.of(UUID.fromString(claims.getSubject()));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    public ResponseCookie buildAuthCookie(String token) {
        return ResponseCookie.from(jwtProperties.cookieName(), token)
                .httpOnly(true)
                .secure(jwtProperties.cookieSecure())
                .sameSite(jwtProperties.cookieSameSite())
                .path("/")
                .maxAge(Duration.ofMillis(jwtProperties.expirationMs()))
                .build();
    }

    public ResponseCookie buildLogoutCookie() {
        return ResponseCookie.from(jwtProperties.cookieName(), "")
                .httpOnly(true)
                .secure(jwtProperties.cookieSecure())
                .sameSite(jwtProperties.cookieSameSite())
                .path("/")
                .maxAge(Duration.ZERO)
                .build();
    }

    public String getCookieName() {
        return jwtProperties.cookieName();
    }

    private SecretKey initializeSigningKey(String configuredSecret) {
        if (configuredSecret != null && configuredSecret.trim().length() >= 32) {
            byte[] keyBytes = configuredSecret.trim().getBytes(StandardCharsets.UTF_8);
            return Keys.hmacShaKeyFor(keyBytes);
        }

        // Ephemeral in-memory fallback for unconfigured local/test runs so startup never uses a weak hardcoded secret
        log.warn("JWT_SECRET is unset or shorter than 32 characters; generating an ephemeral in-memory signing key. Set JWT_SECRET for persistent sessions.");
        byte[] randomKey = new byte[32];
        new SecureRandom().nextBytes(randomKey);
        return Keys.hmacShaKeyFor(randomKey);
    }
}
