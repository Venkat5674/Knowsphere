package com.knowsphere.document;

import com.knowsphere.entity.DocumentFileType;
import com.knowsphere.exception.DocumentProcessingException;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.openxml4j.exceptions.NotOfficeXmlFileException;
import org.apache.poi.xwpf.usermodel.IBodyElement;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableCell;
import org.apache.poi.xwpf.usermodel.XWPFTableRow;
import org.springframework.stereotype.Service;

/**
 * Extracts readable text from PDF (Apache PDFBox) and DOCX (Apache POI) documents
 * while preserving page numbers where available. Does not perform OCR on image-only scans.
 */
@Service
public class DocumentTextExtractor {

    public List<ExtractedPage> extract(byte[] fileBytes, DocumentFileType fileType) {
        if (fileBytes == null || fileBytes.length == 0) {
            throw new DocumentProcessingException("Uploaded document is empty and cannot be processed.");
        }

        List<ExtractedPage> pages = switch (fileType) {
            case PDF -> extractPdf(fileBytes);
            case DOCX -> extractDocx(fileBytes);
        };

        boolean hasReadableText = pages.stream()
                .anyMatch(page -> page.text() != null && !page.text().isBlank());
        if (!hasReadableText) {
            throw new DocumentProcessingException(
                    "No selectable text could be extracted from this document. Image-only scanned files without embedded text are not supported."
            );
        }

        return pages;
    }

    private List<ExtractedPage> extractPdf(byte[] pdfBytes) {
        List<ExtractedPage> pages = new ArrayList<>();
        try (PDDocument pdf = Loader.loadPDF(pdfBytes)) {
            if (pdf.isEncrypted()) {
                throw new DocumentProcessingException(
                        "Password-protected or encrypted PDF documents cannot be processed."
                );
            }

            int totalPages = pdf.getNumberOfPages();
            if (totalPages == 0) {
                throw new DocumentProcessingException("PDF document contains no pages.");
            }

            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);

            for (int pageNum = 1; pageNum <= totalPages; pageNum++) {
                stripper.setStartPage(pageNum);
                stripper.setEndPage(pageNum);
                String pageText = normalizeText(stripper.getText(pdf));
                if (!pageText.isBlank()) {
                    pages.add(new ExtractedPage(pageNum, pageText));
                }
            }
            return pages;
        } catch (InvalidPasswordException ex) {
            throw new DocumentProcessingException(
                    "This PDF is password-protected. Please upload an unlocked version.",
                    ex
            );
        } catch (DocumentProcessingException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new DocumentProcessingException(
                    "Unable to parse the PDF file. The document may be corrupted or malformed.",
                    ex
            );
        }
    }

    private List<ExtractedPage> extractDocx(byte[] docxBytes) {
        try (XWPFDocument document = new XWPFDocument(new ByteArrayInputStream(docxBytes))) {
            StringBuilder builder = new StringBuilder();

            for (IBodyElement element : document.getBodyElements()) {
                if (element instanceof XWPFParagraph paragraph) {
                    String text = paragraph.getText();
                    if (text != null && !text.isBlank()) {
                        builder.append(text.trim()).append("\n\n");
                    }
                } else if (element instanceof XWPFTable table) {
                    for (XWPFTableRow row : table.getRows()) {
                        List<String> cells = new ArrayList<>();
                        for (XWPFTableCell cell : row.getTableCells()) {
                            String cellText = cell.getText();
                            if (cellText != null && !cellText.isBlank()) {
                                cells.add(cellText.trim());
                            }
                        }
                        if (!cells.isEmpty()) {
                            builder.append(String.join(" | ", cells)).append("\n");
                        }
                    }
                    builder.append("\n");
                }
            }

            String fullText = normalizeText(builder.toString());
            if (fullText.isBlank()) {
                return List.of();
            }
            // DOCX does not embed deterministic pagination without a layout engine; pageNumber remains null.
            return List.of(new ExtractedPage(null, fullText));
        } catch (NotOfficeXmlFileException ex) {
            throw new DocumentProcessingException(
                    "The uploaded file is not a valid DOCX OpenXML document.",
                    ex
            );
        } catch (IOException ex) {
            throw new DocumentProcessingException(
                    "Unable to parse the DOCX file. The document may be corrupted.",
                    ex
            );
        }
    }

    private String normalizeText(String raw) {
        if (raw == null) {
            return "";
        }
        return raw
                .replace("\u0000", "")
                .replace("\r\n", "\n")
                .replace('\r', '\n')
                .replaceAll("[ \\t\\f\\x0B]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }
}
