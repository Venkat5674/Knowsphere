package com.knowsphere.document;

import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.entity.DocumentFileType;
import com.knowsphere.exception.InvalidFileException;
import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileValidationService {

    private static final String PDF_MIME = "application/pdf";
    private static final String DOCX_MIME =
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    private final KnowSphereProperties.UploadProperties uploadProperties;

    public FileValidationService(KnowSphereProperties properties) {
        this.uploadProperties = properties.upload();
    }

    public ValidatedFile validate(MultipartFile file, UUID userId) {
        if (file == null || file.isEmpty()) {
            throw new InvalidFileException("Please select a non-empty PDF or DOCX file to upload.");
        }

        if (file.getSize() > uploadProperties.maxFileSizeBytes()) {
            throw new InvalidFileException(
                    "File size exceeds the maximum allowed limit of " + uploadProperties.maxFileSizeMb() + " MB."
            );
        }

        String rawName = file.getOriginalFilename();
        String sanitizedFilename = sanitizeFilename(rawName);
        String extension = extractExtension(sanitizedFilename);

        if (!uploadProperties.allowedExtensions().contains(extension)) {
            throw new InvalidFileException("Unsupported file format. Only PDF and DOCX documents are accepted.");
        }

        String contentType = file.getContentType() != null
                ? file.getContentType().toLowerCase(Locale.ROOT).trim()
                : "";
        if (!contentType.isEmpty() && !uploadProperties.allowedMimeTypes().contains(contentType)
                && !"application/octet-stream".equals(contentType)) {
            throw new InvalidFileException("Invalid MIME type for uploaded document.");
        }

        DocumentFileType fileType = "pdf".equals(extension) ? DocumentFileType.PDF : DocumentFileType.DOCX;
        verifyMagicBytes(file, fileType);

        String resolvedMime = fileType == DocumentFileType.PDF ? PDF_MIME : DOCX_MIME;
        String storagePath = userId + "/" + UUID.randomUUID() + "." + extension;

        return new ValidatedFile(sanitizedFilename, storagePath, fileType, resolvedMime, file.getSize());
    }

    private void verifyMagicBytes(MultipartFile file, DocumentFileType fileType) {
        byte[] header = new byte[4];
        try (InputStream is = file.getInputStream()) {
            int read = is.read(header);
            if (read < 4) {
                throw new InvalidFileException("The uploaded file appears to be empty or corrupted.");
            }
        } catch (IOException ex) {
            throw new InvalidFileException("Unable to inspect uploaded file content.");
        }

        if (fileType == DocumentFileType.PDF) {
            boolean isPdf = header[0] == '%' && header[1] == 'P' && header[2] == 'D' && header[3] == 'F';
            if (!isPdf) {
                throw new InvalidFileException("File signature does not match a valid PDF document.");
            }
        } else {
            boolean isZip = header[0] == 0x50 && header[1] == 0x4B && header[2] == 0x03 && header[3] == 0x04;
            if (!isZip) {
                throw new InvalidFileException("File signature does not match a valid DOCX document.");
            }
        }
    }

    private String sanitizeFilename(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            throw new InvalidFileException("Uploaded file must include a valid filename.");
        }
        String baseName = rawName.replace('\\', '/');
        int lastSlash = baseName.lastIndexOf('/');
        if (lastSlash >= 0) {
            baseName = baseName.substring(lastSlash + 1);
        }
        String cleaned = baseName.replaceAll("[\\r\\n\\t]", "").trim();
        if (cleaned.isEmpty() || cleaned.length() > 255) {
            throw new InvalidFileException("Filename is invalid or exceeds 255 characters.");
        }
        return cleaned;
    }

    private String extractExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            return "";
        }
        return filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    public record ValidatedFile(
            String originalFilename,
            String storagePath,
            DocumentFileType fileType,
            String mimeType,
            long fileSize
    ) {
    }
}
