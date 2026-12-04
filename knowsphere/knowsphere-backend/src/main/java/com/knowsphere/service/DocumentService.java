package com.knowsphere.service;

import com.knowsphere.document.FileValidationService;
import com.knowsphere.document.SupabaseStorageService;
import com.knowsphere.dto.DocumentResponse;
import com.knowsphere.entity.Document;
import com.knowsphere.entity.DocumentStatus;
import com.knowsphere.entity.User;
import com.knowsphere.exception.DocumentProcessingException;
import com.knowsphere.exception.KnowSphereException;
import com.knowsphere.exception.ResourceNotFoundException;
import com.knowsphere.repository.DocumentRepository;
import com.knowsphere.repository.UserRepository;
import com.knowsphere.repository.VectorChunkRepository;
import com.knowsphere.security.RateLimitService;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final FileValidationService fileValidationService;
    private final SupabaseStorageService storageService;
    private final VectorChunkRepository vectorChunkRepository;
    private final DocumentProcessingService processingService;
    private final RateLimitService rateLimitService;

    public DocumentService(
            DocumentRepository documentRepository,
            UserRepository userRepository,
            FileValidationService fileValidationService,
            SupabaseStorageService storageService,
            VectorChunkRepository vectorChunkRepository,
            DocumentProcessingService processingService,
            RateLimitService rateLimitService
    ) {
        this.documentRepository = documentRepository;
        this.userRepository = userRepository;
        this.fileValidationService = fileValidationService;
        this.storageService = storageService;
        this.vectorChunkRepository = vectorChunkRepository;
        this.processingService = processingService;
        this.rateLimitService = rateLimitService;
    }

    public DocumentResponse uploadDocument(UUID userId, MultipartFile file) {
        rateLimitService.assertUploadAllowed(userId);
        FileValidationService.ValidatedFile validated = fileValidationService.validate(file, userId);

        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user account not found."));

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new DocumentProcessingException("Failed to read uploaded file stream.", ex);
        }

        storageService.uploadFile(validated.storagePath(), bytes, validated.mimeType());

        Document document = new Document(
                owner,
                validated.originalFilename(),
                validated.storagePath(),
                validated.fileType(),
                validated.fileSize(),
                DocumentStatus.UPLOADED
        );
        Document saved = documentRepository.save(document);

        processingService.processDocumentAsync(saved.getId());
        return DocumentResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> listDocuments(UUID userId, String search) {
        List<Document> docs = (search == null || search.isBlank())
                ? documentRepository.findAllByUserIdOrderByCreatedAtDesc(userId)
                : documentRepository.findAllByUserIdAndOriginalFilenameContainingIgnoreCaseOrderByCreatedAtDesc(
                        userId,
                        search.trim()
                );

        return docs.stream().map(DocumentResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public DocumentResponse getDocument(UUID userId, UUID documentId) {
        Document document = documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found."));
        return DocumentResponse.from(document);
    }

    @Transactional
    public void deleteDocument(UUID userId, UUID documentId) {
        Document document = documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found."));

        String storagePath = document.getStoragePath();
        vectorChunkRepository.deleteByDocumentId(documentId);
        documentRepository.delete(document);
        storageService.deleteFile(storagePath);
    }

    public DocumentResponse retryProcessing(UUID userId, UUID documentId) {
        Document document = documentRepository.findByIdAndUserId(documentId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found."));

        if (document.getStatus() == DocumentStatus.PROCESSING) {
            throw new KnowSphereException(
                    HttpStatus.CONFLICT,
                    "DOCUMENT_ALREADY_PROCESSING",
                    "This document is currently being processed."
            );
        }

        document.setStatus(DocumentStatus.UPLOADED);
        document.setProcessingError(null);
        Document updated = documentRepository.save(document);

        processingService.processDocumentAsync(updated.getId());
        return DocumentResponse.from(updated);
    }
}
