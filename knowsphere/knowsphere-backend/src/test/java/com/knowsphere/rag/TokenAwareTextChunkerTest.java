package com.knowsphere.rag;

import static org.assertj.core.api.Assertions.assertThat;

import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.document.ExtractedPage;
import java.util.List;
import org.junit.jupiter.api.Test;

class TokenAwareTextChunkerTest {

    @Test
    void splitsLongPageIntoOverlappingChunksPreservingPageNumber() {
        KnowSphereProperties properties = new KnowSphereProperties(
                new KnowSphereProperties.CorsProperties("http://localhost:5173"),
                new KnowSphereProperties.JwtProperties("", 3600000L, "knowsphere_token", false, "Lax"),
                new KnowSphereProperties.SupabaseProperties("", "", "documents"),
                new KnowSphereProperties.AiProperties("", "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-embedding-001", 768),
                new KnowSphereProperties.RagProperties(100, 20, 5, 0.50),
                new KnowSphereProperties.UploadProperties(20, List.of("pdf", "docx"), List.of("application/pdf"))
        );

        TokenAwareTextChunker chunker = new TokenAwareTextChunker(properties);
        String longText = "KnowSphere indexes enterprise documents for semantic retrieval. ".repeat(25);

        List<TextChunk> chunks = chunker.chunkPages(List.of(new ExtractedPage(3, longText)));

        assertThat(chunks).hasSizeGreaterThan(1);
        assertThat(chunks).allSatisfy(chunk -> {
            assertThat(chunk.pageNumber()).isEqualTo(3);
            assertThat(chunk.content()).isNotBlank();
        });
        assertThat(chunks.get(0).chunkIndex()).isEqualTo(0);
        assertThat(chunks.get(1).chunkIndex()).isEqualTo(1);
    }
}
