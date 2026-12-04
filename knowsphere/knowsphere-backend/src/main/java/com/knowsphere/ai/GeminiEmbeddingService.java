package com.knowsphere.ai;

import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.exception.AiServiceException;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingOptions;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.stereotype.Service;

/**
 * Generates 768-dimension vector embeddings using Google Gemini (gemini-embedding-001)
 * via Spring AI, with batching and exponential-backoff retries.
 */
@Service
public class GeminiEmbeddingService {

    private static final Logger log = LoggerFactory.getLogger(GeminiEmbeddingService.class);
    private static final int BATCH_SIZE = 20;
    private static final int MAX_RETRIES = 3;

    private final EmbeddingModel embeddingModel;
    private final KnowSphereProperties.AiProperties aiProperties;

    public GeminiEmbeddingService(EmbeddingModel embeddingModel, KnowSphereProperties properties) {
        this.embeddingModel = embeddingModel;
        this.aiProperties = properties.ai();
    }

    public float[] embedQuery(String query) {
        List<float[]> vectors = embedTexts(List.of(query));
        if (vectors.isEmpty()) {
            throw new AiServiceException("Embedding provider returned an empty vector for the query.");
        }
        return vectors.getFirst();
    }

    public List<float[]> embedTexts(List<String> texts) {
        if (texts == null || texts.isEmpty()) {
            return List.of();
        }
        if (!aiProperties.isConfigured()) {
            throw new AiServiceException("GEMINI_API_KEY is not configured on the backend server.");
        }

        List<float[]> allEmbeddings = new ArrayList<>(texts.size());
        EmbeddingOptions options = EmbeddingOptions.builder()
                .model(aiProperties.embeddingModel())
                .dimensions(aiProperties.embeddingDimensions())
                .build();

        for (int i = 0; i < texts.size(); i += BATCH_SIZE) {
            int end = Math.min(i + BATCH_SIZE, texts.size());
            List<String> batch = texts.subList(i, end);
            List<float[]> batchVectors = executeBatchWithRetry(batch, options);
            allEmbeddings.addAll(batchVectors);
        }

        return allEmbeddings;
    }

    private List<float[]> executeBatchWithRetry(List<String> batch, EmbeddingOptions options) {
        long backoffMs = 1000L;
        Exception lastException = null;

        for (int attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                EmbeddingResponse response = embeddingModel.call(new EmbeddingRequest(batch, options));
                if (response == null || response.getResults() == null || response.getResults().size() != batch.size()) {
                    throw new AiServiceException("Embedding response size did not match requested chunk batch.");
                }

                List<float[]> vectors = new ArrayList<>(batch.size());
                int expectedDims = aiProperties.embeddingDimensions();
                for (var result : response.getResults()) {
                    float[] vector = result.getOutput();
                    if (vector == null || vector.length != expectedDims) {
                        throw new AiServiceException(
                                "Unexpected embedding dimension: expected " + expectedDims
                                        + " but received " + (vector == null ? 0 : vector.length)
                        );
                    }
                    vectors.add(vector);
                }
                return vectors;
            } catch (Exception ex) {
                lastException = ex;
                log.warn(
                        "Gemini embedding batch failed on attempt {}/{}: {}",
                        attempt,
                        MAX_RETRIES,
                        ex.getMessage()
                );
                if (attempt < MAX_RETRIES) {
                    sleepQuietly(backoffMs);
                    backoffMs *= 2;
                }
            }
        }

        throw new AiServiceException(
                "Failed to generate embeddings with Gemini after " + MAX_RETRIES + " attempts.",
                lastException
        );
    }

    private void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }
}
