package vn.hust.unishare.service;

import org.apache.tika.metadata.Metadata;
import org.apache.tika.parser.AutoDetectParser;
import org.apache.tika.parser.ParseContext;
import org.apache.tika.sax.BodyContentHandler;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;

/** Trich xuat van ban tu PDF, DOC, DOCX, PPT, PPTX bang Apache Tika (khong OCR). */
@Component
public class DocumentTextExtractor {

    /** Gioi han ky tu tho de tranh ton qua nhieu RAM voi tai lieu rat lon. */
    private static final int MAX_RAW_CHARS = 400_000;

    public String extract(Path file) {
        if (file == null || !Files.isRegularFile(file)) {
            throw new ResourceNotFoundException("Không tìm thấy file tài liệu.");
        }

        BodyContentHandler handler = new BodyContentHandler(MAX_RAW_CHARS);
        Exception parseError = null;

        try (InputStream input = Files.newInputStream(file)) {
            AutoDetectParser parser = new AutoDetectParser();
            Metadata metadata = new Metadata();
            ParseContext context = new ParseContext();
            parser.parse(input, handler, metadata, context);
        } catch (Exception ex) {
            parseError = ex;
        }

        String text = clean(handler.toString());

        if (text.isEmpty() && parseError != null) {
            String detail = parseError.getMessage();
            throw new AiServiceException("Không đọc được nội dung file tài liệu"
                    + (detail == null || detail.isBlank() ? "." : ": " + truncate(detail, 160)), parseError);
        }

        // Voi file lon, Tika co the dung o gioi han va nem WriteLimitReachedException
        // nhung phan van ban da trich xuat van co ich cho tom tat.
        return text;
    }

    private static String clean(String raw) {
        if (raw == null || raw.isEmpty()) {
            return "";
        }

        String text = raw.replace("\uFEFF", "")
                .replace('\u0000', ' ')
                .replace("\r\n", "\n")
                .replace('\r', '\n')
                .replace('\t', ' ');

        String[] lines = text.split("\n", -1);
        StringBuilder builder = new StringBuilder(text.length());
        int blankLines = 0;

        for (String line : lines) {
            String cleanedLine = line.replaceAll("[\\p{Z}\\s]+", " ").trim();

            if (cleanedLine.isEmpty()) {
                blankLines++;
                if (blankLines <= 1 && builder.length() > 0) {
                    builder.append('\n');
                }
                continue;
            }

            blankLines = 0;
            if (builder.length() > 0 && builder.charAt(builder.length() - 1) != '\n') {
                builder.append('\n');
            }
            builder.append(cleanedLine);
        }

        return builder.toString().trim();
    }

    private static String truncate(String value, int maxLength) {
        String trimmed = value == null ? "" : value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength) + "...";
    }
}
