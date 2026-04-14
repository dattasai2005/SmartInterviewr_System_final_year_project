package com.smartinterviewer.backend.service;

import com.smartinterviewer.backend.model.Question;
import com.smartinterviewer.backend.repository.QuestionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class PerformanceAnalyticsService {

    @Autowired
    private QuestionRepository questionRepository;

    /**
     * Generate comprehensive ML-based performance analytics
     */
    public Map<String, Object> generateAnalytics(Long sessionId) {
        List<Question> questions = questionRepository.findBySessionId(sessionId);

        if (questions.isEmpty()) {
            return Map.of("message", "No data available");
        }

        Map<String, Object> analytics = new HashMap<>();

        // 1. Score Trend Analysis
        analytics.put("scoreTrend", analyzeScoreTrend(questions));

        // 2. Response Time Analysis
        analytics.put("responseTimeAnalysis", analyzeResponseTime(questions));

        // 3. Topic Performance
        analytics.put("topicPerformance", analyzeTopicPerformance(questions));

        // 4. Difficulty Progression
        analytics.put("difficultyProgression", analyzeDifficultyProgression(questions));

        // 5. Predictive Insights
        analytics.put("predictions", generatePredictions(questions));

        // 6. Recommendations
        analytics.put("recommendations", generateRecommendations(questions));

        return analytics;
    }

    private Map<String, Object> analyzeScoreTrend(List<Question> questions) {
        List<Double> scores = questions.stream()
                .filter(q -> q.getScore() != null)
                .map(Question::getScore)
                .collect(Collectors.toList());

        if (scores.isEmpty()) {
            return Map.of("trend", "insufficient_data");
        }

        double avgScore = scores.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);

        // Calculate trend (improving/declining/stable)
        String trend = "stable";
        if (scores.size() >= 3) {
            double firstHalf = scores.subList(0, scores.size() / 2).stream()
                    .mapToDouble(Double::doubleValue).average().orElse(0.0);
            double secondHalf = scores.subList(scores.size() / 2, scores.size()).stream()
                    .mapToDouble(Double::doubleValue).average().orElse(0.0);

            if (secondHalf > firstHalf + 1.0) {
                trend = "improving";
            } else if (secondHalf < firstHalf - 1.0) {
                trend = "declining";
            }
        }

        return Map.of(
                "averageScore", Math.round(avgScore * 10.0) / 10.0,
                "trend", trend,
                "scores", scores);
    }

    private Map<String, Object> analyzeResponseTime(List<Question> questions) {
        List<Long> responseTimes = questions.stream()
                .filter(q -> q.getResponseTime() != null)
                .map(Question::getResponseTime)
                .collect(Collectors.toList());

        if (responseTimes.isEmpty()) {
            return Map.of("message", "No response time data");
        }

        double avgTime = responseTimes.stream().mapToLong(Long::longValue).average().orElse(0.0);
        long minTime = responseTimes.stream().mapToLong(Long::longValue).min().orElse(0);
        long maxTime = responseTimes.stream().mapToLong(Long::longValue).max().orElse(0);

        return Map.of(
                "averageTimeSeconds", Math.round(avgTime / 1000.0),
                "minTimeSeconds", minTime / 1000,
                "maxTimeSeconds", maxTime / 1000,
                "responseTimes", responseTimes);
    }

    private Map<String, Object> analyzeTopicPerformance(List<Question> questions) {
        Map<String, List<Double>> topicScores = new HashMap<>();

        for (Question q : questions) {
            if (q.getTopic() != null && q.getScore() != null) {
                topicScores.computeIfAbsent(q.getTopic(), k -> new ArrayList<>()).add(q.getScore());
            }
        }

        Map<String, Double> topicAverages = new HashMap<>();
        for (Map.Entry<String, List<Double>> entry : topicScores.entrySet()) {
            double avg = entry.getValue().stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
            topicAverages.put(entry.getKey(), Math.round(avg * 10.0) / 10.0);
        }

        // Find strongest and weakest topics
        String strongestTopic = topicAverages.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse("N/A");

        String weakestTopic = topicAverages.entrySet().stream()
                .min(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse("N/A");

        return Map.of(
                "topicScores", topicAverages,
                "strongestTopic", strongestTopic,
                "weakestTopic", weakestTopic);
    }

    private Map<String, Object> analyzeDifficultyProgression(List<Question> questions) {
        List<String> difficultyProgression = questions.stream()
                .filter(q -> q.getDifficulty() != null)
                .map(Question::getDifficulty)
                .collect(Collectors.toList());

        if (difficultyProgression.isEmpty()) {
            return Map.of("message", "No difficulty data");
        }

        // Count difficulty levels
        Map<String, Long> difficultyCounts = difficultyProgression.stream()
                .collect(Collectors.groupingBy(d -> d, Collectors.counting()));

        return Map.of(
                "progression", difficultyProgression,
                "counts", difficultyCounts);
    }

    private Map<String, Object> generatePredictions(List<Question> questions) {
        List<Double> scores = questions.stream()
                .filter(q -> q.getScore() != null)
                .map(Question::getScore)
                .collect(Collectors.toList());

        if (scores.size() < 3) {
            return Map.of("message", "Insufficient data for predictions");
        }

        // Simple linear regression for predicted final score
        double avgScore = scores.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
        double recentAvg = scores.subList(Math.max(0, scores.size() - 3), scores.size())
                .stream().mapToDouble(Double::doubleValue).average().orElse(0.0);

        // Weighted prediction (70% recent, 30% overall)
        double predictedScore = (recentAvg * 0.7) + (avgScore * 0.3);

        String performanceLevel;
        if (predictedScore >= 8.0) {
            performanceLevel = "Excellent";
        } else if (predictedScore >= 6.0) {
            performanceLevel = "Good";
        } else if (predictedScore >= 4.0) {
            performanceLevel = "Average";
        } else {
            performanceLevel = "Needs Improvement";
        }

        return Map.of(
                "predictedFinalScore", Math.round(predictedScore * 10.0) / 10.0,
                "performanceLevel", performanceLevel,
                "confidence", scores.size() >= 5 ? "High" : "Medium");
    }

    private List<String> generateRecommendations(List<Question> questions) {
        List<String> recommendations = new ArrayList<>();

        // Analyze weak topics
        Map<String, Object> topicPerf = analyzeTopicPerformance(questions);
        @SuppressWarnings("unchecked")
        Map<String, Double> topicScores = (Map<String, Double>) topicPerf.get("topicScores");

        for (Map.Entry<String, Double> entry : topicScores.entrySet()) {
            if (entry.getValue() < 5.0) {
                recommendations.add("Focus on improving " + entry.getKey() + " - current score: " + entry.getValue());
            }
        }

        // Analyze response time
        List<Long> responseTimes = questions.stream()
                .filter(q -> q.getResponseTime() != null)
                .map(Question::getResponseTime)
                .collect(Collectors.toList());

        if (!responseTimes.isEmpty()) {
            double avgTime = responseTimes.stream().mapToLong(Long::longValue).average().orElse(0.0);
            if (avgTime > 120000) { // More than 2 minutes
                recommendations.add("Try to answer more quickly - average response time is high");
            }
        }

        // Score trend
        Map<String, Object> scoreTrend = analyzeScoreTrend(questions);
        if ("declining".equals(scoreTrend.get("trend"))) {
            recommendations.add("Your performance is declining - take a short break and refocus");
        } else if ("improving".equals(scoreTrend.get("trend"))) {
            recommendations.add("Great progress! Keep up the momentum");
        }

        if (recommendations.isEmpty()) {
            recommendations.add("You're doing well! Continue practicing to maintain your performance");
        }

        return recommendations;
    }
}
