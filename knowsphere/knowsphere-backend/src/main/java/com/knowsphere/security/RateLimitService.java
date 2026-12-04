package com.knowsphere.security;

import com.knowsphere.exception.RateLimitExceededException;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

@Service
public class RateLimitService {

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

    public void assertChatAllowed(UUID userId) {
        Bucket bucket = buckets.computeIfAbsent(
                "chat:" + userId,
                key -> Bucket.builder()
                        .addLimit(Bandwidth.builder()
                                .capacity(20)
                                .refillGreedy(20, Duration.ofMinutes(1))
                                .build())
                        .build()
        );

        if (!bucket.tryConsume(1)) {
            throw new RateLimitExceededException("Too many AI requests. Please wait a moment before sending another question.");
        }
    }

    public void assertUploadAllowed(UUID userId) {
        Bucket bucket = buckets.computeIfAbsent(
                "upload:" + userId,
                key -> Bucket.builder()
                        .addLimit(Bandwidth.builder()
                                .capacity(10)
                                .refillGreedy(10, Duration.ofMinutes(5))
                                .build())
                        .build()
        );

        if (!bucket.tryConsume(1)) {
            throw new RateLimitExceededException("Upload rate limit reached. Please wait before uploading more documents.");
        }
    }
}
