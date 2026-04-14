package com.smartinterviewer.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InterviewHistoryDTO {

    private Long sessionId;
    private String targetRole;
    private String status;
    private Double overallScore;
    private LocalDateTime startedAt;
    private LocalDateTime endedAt;
    private Long durationMinutes;

    private List<QuestionDetail> questions;
    private List<String> preGeneratedQuestions;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class QuestionDetail {
        private Long questionId;
        private String questionText;
        private String userAnswer;
        private String aiFeedback;
        private Double score;
        private LocalDateTime timestamp;
    }
}
