package com.knowsphere.document;

import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.exception.DocumentProcessingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Integrates with Supabase Storage REST API using the server-side service role key.
 */
@Service
public class SupabaseStorageService {

    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);

    private final KnowSphereProperties.SupabaseProperties supabaseProperties;
    private final RestClient restClient;

    public SupabaseStorageService(KnowSphereProperties properties, RestClient.Builder restClientBuilder) {
        this.supabaseProperties = properties.supabase();
        this.restClient = restClientBuilder.build();
    }

    public void uploadFile(String storagePath, byte[] bytes, String contentType) {
        assertConfigured();
        String url = buildObjectUrl(storagePath);

        try {
            restClient.post()
                    .uri(url)
                    .header("Authorization", "Bearer " + supabaseProperties.serviceRoleKey())
                    .header("apikey", supabaseProperties.serviceRoleKey())
                    .header("x-upsert", "false")
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(bytes)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            log.error("Failed to upload document to Supabase Storage at {}", storagePath, ex);
            throw new DocumentProcessingException("Failed to store uploaded document in cloud storage.", ex);
        }
    }

    public byte[] downloadFile(String storagePath) {
        assertConfigured();
        String url = buildObjectUrl(storagePath);

        try {
            byte[] content = restClient.get()
                    .uri(url)
                    .header("Authorization", "Bearer " + supabaseProperties.serviceRoleKey())
                    .header("apikey", supabaseProperties.serviceRoleKey())
                    .retrieve()
                    .body(byte[].class);

            if (content == null || content.length == 0) {
                throw new DocumentProcessingException("Stored document content is empty.");
            }
            return content;
        } catch (RestClientException ex) {
            log.error("Failed to download document from Supabase Storage at {}", storagePath, ex);
            throw new DocumentProcessingException("Failed to retrieve document from cloud storage.", ex);
        }
    }

    public void deleteFile(String storagePath) {
        if (!supabaseProperties.isStorageConfigured()) {
            log.warn("Skipping Supabase Storage delete for {} because storage is not configured.", storagePath);
            return;
        }
        String url = buildObjectUrl(storagePath);

        try {
            restClient.delete()
                    .uri(url)
                    .header("Authorization", "Bearer " + supabaseProperties.serviceRoleKey())
                    .header("apikey", supabaseProperties.serviceRoleKey())
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            log.warn("Could not delete object {} from Supabase Storage: {}", storagePath, ex.getMessage());
        }
    }

    private String buildObjectUrl(String storagePath) {
        String baseUrl = supabaseProperties.url().replaceAll("/+$", "");
        String bucket = supabaseProperties.storageBucket().trim();
        return baseUrl + "/storage/v1/object/" + bucket + "/" + storagePath;
    }

    private void assertConfigured() {
        if (!supabaseProperties.isStorageConfigured()) {
            throw new DocumentProcessingException(
                    "Supabase Storage is not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_STORAGE_BUCKET."
            );
        }
    }
}
