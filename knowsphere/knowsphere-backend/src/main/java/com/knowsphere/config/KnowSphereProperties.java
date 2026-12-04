package com.knowsphere.config;

import java.util.Arrays;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "knowsphere")
public record KnowSphereProperties(
        CorsProperties cors,
        JwtProperties jwt,
        SupabaseProperties supabase,
        AiProperties ai,
        RagProperties rag,
        UploadProperties upload
) {

    public record CorsProperties(String allowedOrigins) {
        public List<String> allowedOriginList() {
            if (allowedOrigins == null || allowedOrigins.isBlank()) {
                return List.of("http://localhost:5173");
            }
            return Arrays.stream(allowedOrigins.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isBlank())
                    .toList();
        }
    }

    public record JwtProperties(
            String secret,
            long expirationMs,
            String cookieName,
            boolean cookieSecure,
            String cookieSameSite
    ) {
        public boolean isConfigured() {
            return secret != null && secret.trim().length() >= 32;
        }
    }

    public record SupabaseProperties(
            String url,
            String serviceRoleKey,
            String storageBucket
    ) {
        public boolean isStorageConfigured() {
            return url != null && !url.isBlank()
                    && serviceRoleKey != null && !serviceRoleKey.isBlank()
                    && storageBucket != null && !storageBucket.isBlank();
        }
    }

    public record AiProperties(
            String apiKey,
            String primaryModel,
            String backupModel,
            String embeddingModel,
            int embeddingDimensions
    ) {
        public boolean isConfigured() {
            return apiKey != null && !apiKey.isBlank();
        }
    }

    public record RagProperties(
            int chunkSizeTokens,
            int chunkOverlapTokens,
            int topK,
            double similarityThreshold
    ) {
    }

    public record UploadProperties(
            int maxFileSizeMb,
            List<String> allowedExtensions,
            List<String> allowedMimeTypes
    ) {
        public long maxFileSizeBytes() {
            return (long) maxFileSizeMb * 1024L * 1024L;
        }
    }
}
