package com.knowsphere.service;

import com.knowsphere.ai.GeminiEmbeddingService;
import com.knowsphere.document.DocumentTextExtractor;
import com.knowsphere.document.ExtractedPage;
import com.knowsphere.document.SupabaseStorageService;
import com.knowsphere.entity.Document;
import com.knowsphere.entity.DocumentStatus;
import com.knowsphere.exception.DocumentProcessingException;
import com.knowsphere.rag.ChunkEmbeddingRecord;
import com.knowsphere.rag.TextChunk;
import com.knowsphere.rag.TokenAwareTextChunker;
import com.knowsphere.repository.DocumentRepository;
import com.knowsphere.repository.VectorChunkRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * Runs the asynchronous document ingestion pipeline:
 * Download -> Extract Text -> Chunk -> Embed via Gemini -> Idempotent pgvector Storage -> COMPLETED.
 */
@Service
public class DocumentProcessingService {

    private static final Logger log = LoggerFactory.getLogger(DocumentProcessingService.class);

    private final DocumentRepository documentRepository;
    private final SupabaseStorageService storageService;
    private final DocumentTextExtractor textExtractor;
    private final TokenAwareTextChunker chunker;
    private final GeminiEmbeddingService embeddingService;
    private final VectorChunkRepository vectorChunkRepository;

    public DocumentProcessingService(
            DocumentRepository documentRepository,
            SupabaseStorageService storageService,
            DocumentTextExtractor textExtractor,
            TokenAwareTextChunker chunker,
            GeminiEmbeddingService embeddingService,
            VectorChunkRepository vectorChunkRepository
    ) {
        this.documentRepository = documentRepository;
        this.storageService = storageService;
        this.textExtractor = textExtractor;
        this.chunker = chunker;
        this.embeddingService = embeddingService;
        this.vectorChunkRepository = vectorChunkRepository;
    }

    @Async("documentProcessingExecutor")
    public void processDocumentAsync(UUID documentId) {
        processDocument(documentId);
    }

    public void processDocument(UUID documentId) {
        Document document = documentRepository.findById(documentId).orElse(null);
        if (document == null) {
            log.warn("Skipping processing for missing document {}", documentId);
            return;
        }

        UUID userId = document.getUser().getId();
        log.info("Starting processing pipeline for document {} ({})", documentId, document.getOriginalFilename());

        try {
            document.setStatus(DocumentStatus.PROCESSING);
            document.setProcessingError(null);
            documentRepository.save(document);

            byte[] fileBytes = storageService.downloadFile(document.getStoragePath());
            List<ExtractedPage> pages = textExtractor.extract(fileBytes, document.getFileType());
            List<TextChunk> chunks = chunker.chunkPages(pages);

            if (chunks.isEmpty()) {
                throw new DocumentProcessingException("No indexable text chunks were produced from this document.");
            }

            List<String> chunkTexts = chunks.stream().map(TextChunk::content).toList();
            List<float[]> embeddings = embeddingService.embedTexts(chunkTexts);

            List<ChunkEmbeddingRecord> records = new ArrayList<>(chunks.size());
            for (int i = 0; i < chunks.size(); i++) {
                TextChunk chunk = chunks.get(i);
                records.add(new ChunkEmbeddingRecord(
                        document.getId(),
                        userId,
                        chunk.chunkIndex(),
                        chunk.content(),
                        chunk.pageNumber(),
                        embeddings.get(i)
                ));
            }

            // Idempotently replace any prior chunks inside a single transaction
            vectorChunkRepository.replaceDocumentChunks(document.getId(), records);

            document.setTotalChunks(records.size());
            document.setStatus(DocumentStatus.COMPLETED);
            document.setProcessingError(null);
            documentRepository.save(document);

            log.info("Completed processing document {} with {} vector chunks", documentId, records.size());
        } catch (Exception ex) {
            log.error("Processing failed for document {}: {}", documentId, ex.getMessage(), ex);
            String safeError = truncateErrorMessage(ex.getMessage());
            documentRepository.findById(documentId).ifPresent(doc -> {
                doc.setStatus(DocumentStatus.FAILED);
                doc.setTotalChunks(0);
                doc.setProcessingError(safeError);
                documentRepository.save(doc);
            });
        }
    }

    private String truncateErrorMessage(String raw) {
        if (raw == null || raw.isBlank()) {
            return "Document processing failed unexpectedly. Please retry or upload a clean copy.";
        }
        String trimmed = raw.trim();
        return trimmed.length() > 500 ? trimmed.substring(0, 500) : trimmed;
    }
}
