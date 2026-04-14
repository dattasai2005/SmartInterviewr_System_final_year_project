package com.smartinterviewer.backend.service;

import com.smartinterviewer.backend.dto.InterviewHistoryDTO;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.format.DateTimeFormatter;

@Service
public class PdfExportService {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("MMM dd, yyyy HH:mm");
    private static final float MARGIN = 50;
    private static final float FONT_SIZE_TITLE = 18;
    private static final float FONT_SIZE_HEADER = 14;
    private static final float FONT_SIZE_NORMAL = 11;
    private static final float LEADING = 14.5f;

    public byte[] generateInterviewReport(InterviewHistoryDTO history) {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);

            float yPosition = page.getMediaBox().getHeight() - MARGIN;
            PDPageContentStream contentStream = new PDPageContentStream(document, page);

            // Title
            contentStream.beginText();
            contentStream.setFont(PDType1Font.HELVETICA_BOLD, FONT_SIZE_TITLE);
            contentStream.newLineAtOffset(MARGIN, yPosition);
            contentStream.showText("Interview Session Report");
            contentStream.endText();
            yPosition -= 30;

            // Session Details
            yPosition = writeLine(contentStream, "Session ID: " + history.getSessionId(), FONT_SIZE_NORMAL, true,
                    yPosition, document, page);
            yPosition = writeLine(contentStream, "Role: " + history.getTargetRole(), FONT_SIZE_NORMAL, false, yPosition,
                    document, page);
            yPosition = writeLine(contentStream, "Status: " + history.getStatus(), FONT_SIZE_NORMAL, false, yPosition,
                    document, page);
            if (history.getOverallScore() != null) {
                yPosition = writeLine(contentStream,
                        "Overall Score: " + String.format("%.2f", history.getOverallScore()) + "/10", FONT_SIZE_NORMAL,
                        false, yPosition, document, page);
            }
            yPosition = writeLine(contentStream, "Started: " + history.getStartedAt().format(DATE_FORMATTER),
                    FONT_SIZE_NORMAL, false, yPosition, document, page);
            yPosition -= 20;

            // Questions Header
            yPosition = writeLine(contentStream, "Questions & Answers", FONT_SIZE_HEADER, true, yPosition, document,
                    page);
            yPosition -= 10;

            int qNum = 1;
            for (InterviewHistoryDTO.QuestionDetail q : history.getQuestions()) {
                // Check pagination (simple check)
                if (yPosition < MARGIN + 50) {
                    contentStream.close();
                    page = new PDPage(PDRectangle.A4);
                    document.addPage(page);
                    contentStream = new PDPageContentStream(document, page);
                    yPosition = page.getMediaBox().getHeight() - MARGIN;
                }

                // Question
                yPosition = writeWrappedText(contentStream, "Q" + qNum + ": " + q.getQuestionText(), FONT_SIZE_NORMAL,
                        true, yPosition);

                // Answer
                String answer = q.getUserAnswer() != null ? q.getUserAnswer() : "No answer provided";
                yPosition = writeWrappedText(contentStream, "Answer: " + answer, FONT_SIZE_NORMAL, false, yPosition);

                // Feedback
                if (q.getAiFeedback() != null) {
                    yPosition = writeWrappedText(contentStream, "Feedback: " + q.getAiFeedback().replace("\n", " "), 9,
                            false, yPosition); // Simple replace newlines for now
                }

                // Score
                if (q.getScore() != null) {
                    yPosition = writeLine(contentStream, "Score: " + String.format("%.2f", q.getScore()) + "/10", 10,
                            true, yPosition, document, page);
                }

                yPosition -= 15;
                qNum++;
            }

            contentStream.close();
            document.save(baos);
            return baos.toByteArray();

        } catch (IOException e) {
            throw new RuntimeException("Error generating PDF report", e);
        }
    }

    private float writeLine(PDPageContentStream contentStream, String text, float fontSize, boolean isBold, float y,
            PDDocument doc, PDPage page) throws IOException {
        contentStream.beginText();
        contentStream.setFont(isBold ? PDType1Font.HELVETICA_BOLD : PDType1Font.HELVETICA, fontSize);
        contentStream.newLineAtOffset(MARGIN, y);
        contentStream.showText(text);
        contentStream.endText();
        return y - LEADING;
    }

    // A simplified wrapped text helper
    private float writeWrappedText(PDPageContentStream contentStream, String text, float fontSize, boolean isBold,
            float y) throws IOException {
        float width = PDRectangle.A4.getWidth() - 2 * MARGIN;
        contentStream.setFont(isBold ? PDType1Font.HELVETICA_BOLD : PDType1Font.HELVETICA, fontSize);

        String[] words = text.split(" ");
        StringBuilder line = new StringBuilder();

        for (String word : words) {
            String checkLine = line + word + " ";
            float lineWidth = (PDType1Font.HELVETICA.getStringWidth(checkLine) / 1000) * fontSize;

            if (lineWidth > width) {
                contentStream.beginText();
                contentStream.newLineAtOffset(MARGIN, y);
                contentStream.showText(line.toString());
                contentStream.endText();
                y -= LEADING;
                line = new StringBuilder(word + " ");
            } else {
                line.append(word).append(" ");
            }
        }

        // Final line
        contentStream.beginText();
        contentStream.newLineAtOffset(MARGIN, y);
        contentStream.showText(line.toString());
        contentStream.endText();
        return y - LEADING;
    }
}
