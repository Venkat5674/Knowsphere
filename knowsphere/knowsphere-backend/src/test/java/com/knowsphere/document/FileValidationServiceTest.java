package com.knowsphere.document;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.entity.DocumentFileType;
import com.knowsphere.exception.InvalidFileException;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class FileValidationServiceTest {

    private FileValidationService validationService;

    @BeforeEach
    void setUp() {
        KnowSphereProperties properties = new KnowSphereProperties(
                new KnowSphereProperties.CorsProperties("http://localhost:5173"),
                new KnowSphereProperties.JwtProperties("", 3600000L, "knowsphere_token", false, "Lax"),
                new KnowSphereProperties.SupabaseProperties("", "", "documents"),
                new KnowSphereProperties.AiProperties("", "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-embedding-001", 768),
                new KnowSphereProperties.RagProperties(1000, 150, 5, 0.50),
                new KnowSphereProperties.UploadProperties(
                        20,
                        List.of("pdf", "docx"),
                        List.of(
                                "application/pdf",
                                "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        )
                )
        );
        validationService = new FileValidationService(properties);
    }

    @Test
    void acceptsValidPdfFileSignature() {
        byte[] pdfBytes = "%PDF-1.7 sample content".getBytes();
        MockMultipartFile file = new MockMultipartFile("file", "quarterly-report.pdf", "application/pdf", pdfBytes);

        FileValidationService.ValidatedFile validated = validationService.validate(file, UUID.randomUUID());

        assertThat(validated.fileType()).isEqualTo(DocumentFileType.PDF);
        assertThat(validated.originalFilename()).isEqualTo("quarterly-report.pdf");
        assertThat(validated.storagePath()).endsWith(".pdf");
    }

    @Test
    void rejectsUnsupportedExtension() {
        MockMultipartFile file = new MockMultipartFile("file", "script.exe", "application/octet-stream", "MZ00".getBytes());

        assertThatThrownBy(() -> validationService.validate(file, UUID.randomUUID()))
                .isInstanceOf(InvalidFileException.class)
                .hasMessageContaining("Only PDF and DOCX");
    }

    @Test
    void rejectsSpoofedPdfSignature() {
        MockMultipartFile file = new MockMultipartFile("file", "fake.pdf", "application/pdf", "NOT_A_PDF".getBytes());

        assertThatThrownBy(() -> validationService.validate(file, UUID.randomUUID()))
                .isInstanceOf(InvalidFileException.class)
                .hasMessageContaining("File signature does not match");
    }
}
