package com.smartinterviewer.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InterviewAnalyticsDTO {

    private Long userId;
    private Integer totalSessions;
    private Double averageScore;
    private Integer totalQuestions;
    private Long totalTimeMinutes;

    // Score trends over time
    private List<ScoreTrend> scoreTrends;

    // Performance by topic/role
    private List<TopicPerformance> topicPerformance;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ScoreTrend {
        private String date; // Format: YYYY-MM-DD
        private Double averageScore;
        private Integer sessionCount;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TopicPerformance {
        private String topic; // Target role
        private Double averageScore;
        private Integer questionCount;
        private Integer sessionCount;
    }
}
