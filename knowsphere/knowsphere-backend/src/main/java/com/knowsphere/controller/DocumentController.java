package com.knowsphere.controller;

import com.knowsphere.dto.ApiResponse;
import com.knowsphere.dto.DocumentResponse;
import com.knowsphere.security.UserPrincipal;
import com.knowsphere.service.DocumentService;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<DocumentResponse>> upload(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") MultipartFile file
    ) {
        DocumentResponse doc = documentService.uploadDocument(principal.getId(), file);
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.ok("Document uploaded and queued for processing.", doc));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<DocumentResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(value = "search", required = false) String search
    ) {
        return ResponseEntity.ok(ApiResponse.ok(documentService.listDocuments(principal.getId(), search)));
    }

    @GetMapping("/{documentId}")
    public ResponseEntity<ApiResponse<DocumentResponse>> get(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID documentId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(documentService.getDocument(principal.getId(), documentId)));
    }

    @DeleteMapping("/{documentId}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID documentId
    ) {
        documentService.deleteDocument(principal.getId(), documentId);
        return ResponseEntity.ok(ApiResponse.okMessage("Document deleted successfully."));
    }

    @PostMapping("/{documentId}/retry")
    public ResponseEntity<ApiResponse<DocumentResponse>> retry(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID documentId
    ) {
        DocumentResponse doc = documentService.retryProcessing(principal.getId(), documentId);
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.ok("Document queued for reprocessing.", doc));
    }
}
