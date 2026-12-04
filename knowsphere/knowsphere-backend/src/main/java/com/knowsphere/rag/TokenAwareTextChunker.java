package com.knowsphere.rag;

import com.knowsphere.config.KnowSphereProperties;
import com.knowsphere.document.ExtractedPage;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Configurable token-approximating text chunker.
 * Uses a documented approximation of ~4 characters per English token (~1,000 tokens = ~4,000 chars,
 * ~150 tokens overlap = ~600 chars) while preferring paragraph and sentence boundaries and
 * preserving source page numbers.
 */
@Component
public class TokenAwareTextChunker {

    private static final int APPROX_CHARS_PER_TOKEN = 4;

    private final int maxChunkChars;
    private final int overlapChars;

    public TokenAwareTextChunker(KnowSphereProperties properties) {
        int chunkTokens = Math.max(100, properties.rag().chunkSizeTokens());
        int overlapTokens = Math.max(0, Math.min(properties.rag().chunkOverlapTokens(), chunkTokens / 2));
        this.maxChunkChars = chunkTokens * APPROX_CHARS_PER_TOKEN;
        this.overlapChars = overlapTokens * APPROX_CHARS_PER_TOKEN;
    }

    public List<TextChunk> chunkPages(List<ExtractedPage> pages) {
        List<TextChunk> chunks = new ArrayList<>();
        if (pages == null || pages.isEmpty()) {
            return chunks;
        }

        int chunkIndex = 0;
        for (ExtractedPage page : pages) {
            if (page.text() == null || page.text().isBlank()) {
                continue;
            }
            List<String> pageSegments = splitText(page.text());
            for (String segment : pageSegments) {
                String trimmed = segment.trim();
                if (!trimmed.isEmpty()) {
                    chunks.add(new TextChunk(chunkIndex++, page.pageNumber(), trimmed));
                }
            }
        }
        return chunks;
    }

    private List<String> splitText(String text) {
        List<String> result = new ArrayList<>();
        int length = text.length();
        int start = 0;

        while (start < length) {
            int end = Math.min(start + maxChunkChars, length);

            if (end < length) {
                end = findNaturalBreakPoint(text, start, end);
            }

            String chunk = text.substring(start, end).trim();
            if (!chunk.isEmpty()) {
                result.add(chunk);
            }

            if (end >= length) {
                break;
            }

            int nextStart = Math.max(start + 1, end - overlapChars);
            if (nextStart > start && nextStart < length) {
                // Align overlap start cleanly to a word boundary
                int spaceAfter = text.indexOf(' ', nextStart);
                if (spaceAfter > nextStart && spaceAfter < end) {
                    nextStart = spaceAfter + 1;
                }
            }
            start = nextStart;
        }

        return result;
    }

    private int findNaturalBreakPoint(String text, int start, int targetEnd) {
        int minAcceptable = start + (int) ((targetEnd - start) * 0.65);

        int paragraphBreak = text.lastIndexOf("\n\n", targetEnd);
        if (paragraphBreak >= minAcceptable) {
            return paragraphBreak;
        }

        int lineBreak = text.lastIndexOf('\n', targetEnd);
        if (lineBreak >= minAcceptable) {
            return lineBreak;
        }

        for (int i = targetEnd; i >= minAcceptable; i--) {
            char c = text.charAt(i - 1);
            if ((c == '.' || c == '?' || c == '!') && i < text.length() && Character.isWhitespace(text.charAt(i))) {
                return i;
            }
        }

        int spaceBreak = text.lastIndexOf(' ', targetEnd);
        if (spaceBreak >= minAcceptable) {
            return spaceBreak;
        }

        return targetEnd;
    }
}
