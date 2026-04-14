package com.smartinterviewer.backend.controller;

import com.smartinterviewer.backend.model.InterviewSession;
import com.smartinterviewer.backend.model.User;
import com.smartinterviewer.backend.repository.InterviewSessionRepository;
import com.smartinterviewer.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/interviews")
public class InterviewController {

    @Autowired
    private InterviewSessionRepository sessionRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.smartinterviewer.backend.service.AiService aiService;

    @Autowired
    private com.smartinterviewer.backend.repository.QuestionRepository questionRepository;

    @Autowired
    private com.smartinterviewer.backend.service.ResumeService resumeService;

    @Autowired
    private com.smartinterviewer.backend.service.CodeExecutionService codeExecutionService;

    @Autowired
    private com.smartinterviewer.backend.service.DifficultyService difficultyService;

    @PostMapping(value = "/start", consumes = { "multipart/form-data" })
    public ResponseEntity<?> startInterview(
            @RequestParam("userId") String userIdStr,
            @RequestParam("role") String role,
            @RequestParam(value = "resume", required = false) org.springframework.web.multipart.MultipartFile resume) {

        if (userIdStr == null || role == null) {
            return ResponseEntity.badRequest().body("userId and role are required");
        }

        Long userId = Long.parseLong(userIdStr);
        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));

        String resumeText = null;
        if (resume != null && !resume.isEmpty()) {
            try {
                resumeText = resumeService.extractText(resume);
            } catch (Exception e) {
                return ResponseEntity.status(500).body("Failed to parse resume: " + e.getMessage());
            }
        } else {
            // Fallback to user's stored resume if available?
            // resumeText = user.getResumeText();
            // For now, let's just stick to the uploaded one for this session.
        }

        InterviewSession session = InterviewSession.builder()
                .user(user)
                .targetRole(role)
                .resumeContext(resumeText)
                .build();

        sessionRepository.save(session);

        // 1. Generate the first technical question dynamically via AI (accepting a
        // small latency)
        String firstQuestion = aiService.generateQuestion(role, "Medium", "General", resumeText,
                new java.util.ArrayList<>());
        if (firstQuestion == null || firstQuestion.isEmpty() || firstQuestion.startsWith("Error")
                || firstQuestion.startsWith("Could not")) {
            firstQuestion = "To start our technical interview, could you describe a complex algorithm you've implemented and the data structures you used?";
        }

        // Store the initial question so it's not lost
        session.setPreGeneratedQuestionsString(firstQuestion);
        sessionRepository.save(session);

        java.util.List<String> initialQuestions = new java.util.ArrayList<>();
        initialQuestions.add(firstQuestion);

        // 2. Start background thread to generate the real technical questions (4 more)
        final String finalResumeText = resumeText;
        final String finalFirstQuestion = firstQuestion;
        new Thread(() -> {
            try {
                java.util.List<String> additionalQuestions = aiService.generateQuestions(role, "Medium", "General",
                        finalResumeText, 4);
                if (additionalQuestions != null && !additionalQuestions.isEmpty()) {
                    java.util.List<String> allQuestions = new java.util.ArrayList<>();
                    allQuestions.add(finalFirstQuestion);
                    allQuestions.addAll(additionalQuestions);

                    // Retrieve latest session from DB to avoid overriding other updates
                    InterviewSession updatedSession = sessionRepository.findById(session.getId()).orElse(null);
                    if (updatedSession != null) {
                        updatedSession.setPreGeneratedQuestionsString(String.join("|||", allQuestions));
                        sessionRepository.save(updatedSession);
                    }
                }
            } catch (Exception e) {
                e.printStackTrace();
            }
        }).start();

        return ResponseEntity.ok(Map.of(
                "session", session,
                "firstQuestion", firstQuestion,
                "questions", initialQuestions,
                "difficulty", "Medium"));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getUserSessions(@PathVariable Long userId) {
        return ResponseEntity.ok(sessionRepository.findByUser_Id(userId));
    }

    @PostMapping("/{sessionId}/question")
    public ResponseEntity<?> getNextQuestion(@PathVariable Long sessionId) {
        return sessionRepository.findById(sessionId).map(session -> {
            String resumeContext = session.getResumeContext();

            // 1. Calculate Adaptive Difficulty using DifficultyService
            String difficulty = difficultyService.calculateAdaptiveDifficulty(sessionId);

            // Fetch previous questions to avoid repetition
            java.util.List<String> previousQuestions = questionRepository.findBySessionId(sessionId).stream()
                    .map(com.smartinterviewer.backend.model.Question::getQuestionText)
                    .collect(java.util.stream.Collectors.toList());

            // 2. Generate Question with dynamic difficulty
            String question = aiService.generateQuestion(session.getTargetRole(), difficulty, "General", resumeContext,
                    previousQuestions);
            return ResponseEntity.ok(Map.of("question", question, "difficulty", difficulty));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{sessionId}/answer")
    public ResponseEntity<?> submitAnswer(@PathVariable Long sessionId, @RequestBody Map<String, Object> payload) {
        return sessionRepository.findById(sessionId).map(session -> {
            String question = (String) payload.get("question");
            String answer = (String) payload.get("answer");
            Long responseTime = payload.get("responseTime") != null ? ((Number) payload.get("responseTime")).longValue()
                    : null;
            String difficulty = (String) payload.get("difficulty");

            if (question == null || answer == null) {
                return ResponseEntity.badRequest().body("Question and Answer required");
            }

            String evaluation = aiService.evaluateAnswer(question, answer, session.getTargetRole());

            // Parse score from evaluation (format: "Score: X/10\nFeedback: ...")
            Double score = extractScore(evaluation);

            // Extract topic from question (simple keyword extraction)
            String topic = extractTopic(question);

            // Save to database with enhanced tracking
            com.smartinterviewer.backend.model.Question questionEntity = com.smartinterviewer.backend.model.Question
                    .builder()
                    .session(session)
                    .questionText(question)
                    .userAnswer(answer)
                    .aiFeedback(evaluation)
                    .score(score)
                    .difficulty(difficulty)
                    .responseTime(responseTime)
                    .topic(topic)
                    .build();
            questionRepository.save(questionEntity);

            return ResponseEntity.ok(Map.of("evaluation", evaluation));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{sessionId}/end")
    public ResponseEntity<?> endSession(@PathVariable Long sessionId, @RequestBody Map<String, Object> payload) {
        return sessionRepository.findById(sessionId).map(session -> {
            String status = (String) payload.getOrDefault("status", "COMPLETED");
            Integer violationCount = (Integer) payload.getOrDefault("violationCount", 0);

            session.setStatus(status);
            session.setViolationCount(violationCount);
            session.setEndedAt(LocalDateTime.now());

            // Calculate overall score if not set
            if (session.getOverallScore() == null) {
                List<com.smartinterviewer.backend.model.Question> questions = questionRepository
                        .findBySessionId(sessionId);
                if (!questions.isEmpty()) {
                    double avg = questions.stream()
                            .filter(q -> q.getScore() != null)
                            .mapToDouble(com.smartinterviewer.backend.model.Question::getScore)
                            .average()
                            .orElse(0.0);
                    session.setOverallScore(Math.round(avg * 10.0) / 10.0);
                } else {
                    session.setOverallScore(0.0);
                }
            }

            sessionRepository.save(session);
            return ResponseEntity.ok(session);
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{sessionId}/transcribe")
    public ResponseEntity<?> transcribeAudio(@PathVariable Long sessionId,
            @RequestParam("audio") org.springframework.web.multipart.MultipartFile audioFile) {
        // We could verify sessionId exists, but strictly not needed for pure
        // transcription proxy
        // But good for security later
        if (sessionRepository.existsById(sessionId)) {
            String transcript = aiService.transcribeAudio(audioFile);
            return ResponseEntity.ok(Map.of("transcript", transcript));
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/{sessionId}/execute")
    public ResponseEntity<?> executeCode(@PathVariable Long sessionId, @RequestBody Map<String, String> payload) {
        String language = payload.get("language");
        String code = payload.get("code");

        if (language == null || code == null) {
            return ResponseEntity.badRequest().body("Language and Code are required");
        }

        String output = codeExecutionService.executeCode(language, code);
        return ResponseEntity.ok(Map.of("output", output));
    }

    @GetMapping("/heartbeat")
    public ResponseEntity<?> checkHeartbeat() {
        return ResponseEntity.ok(Map.of("status", "alive", "timestamp", System.currentTimeMillis()));
    }

    @Autowired
    private com.smartinterviewer.backend.service.PdfExportService pdfExportService;

    @Autowired
    private com.smartinterviewer.backend.service.PerformanceAnalyticsService performanceAnalyticsService;

    @GetMapping("/analytics/detailed/{sessionId}")
    public ResponseEntity<?> getDetailedAnalytics(@PathVariable Long sessionId) {
        try {
            Map<String, Object> analytics = performanceAnalyticsService.generateAnalytics(sessionId);
            return ResponseEntity.ok(analytics);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Failed to generate analytics"));
        }
    }

    @GetMapping("/analytics/{userId}")
    public ResponseEntity<?> getAnalytics(@PathVariable Long userId) {
        try {
            var sessions = sessionRepository.findByUser_Id(userId);

            if (sessions.isEmpty()) {
                return ResponseEntity.ok(com.smartinterviewer.backend.dto.InterviewAnalyticsDTO.builder()
                        .userId(userId)
                        .totalSessions(0)
                        .averageScore(0.0)
                        .totalQuestions(0)
                        .totalTimeMinutes(0L)
                        .scoreTrends(java.util.Collections.emptyList())
                        .topicPerformance(java.util.Collections.emptyList())
                        .build());
            }

            // Calculate statistics
            int totalSessions = sessions.size();
            int totalQuestions = 0;
            double totalScore = 0;
            int scoredQuestions = 0;
            long totalTimeMinutes = 0;

            // Group by date for trends
            java.util.Map<String, java.util.List<Double>> scoresByDate = new java.util.HashMap<>();
            // Group by topic
            java.util.Map<String, java.util.List<Double>> scoresByTopic = new java.util.HashMap<>();
            java.util.Map<String, Integer> questionsByTopic = new java.util.HashMap<>();

            for (var session : sessions) {
                var questions = questionRepository.findBySessionId(session.getId());
                totalQuestions += questions.size();

                if (session.getStartedAt() != null && session.getEndedAt() != null) {
                    totalTimeMinutes += java.time.Duration.between(
                            session.getStartedAt(), session.getEndedAt()).toMinutes();
                }

                String dateKey = session.getStartedAt().toLocalDate().toString();
                scoresByDate.putIfAbsent(dateKey, new java.util.ArrayList<>());

                String topic = session.getTargetRole();
                scoresByTopic.putIfAbsent(topic, new java.util.ArrayList<>());
                questionsByTopic.put(topic, questionsByTopic.getOrDefault(topic, 0) + questions.size());

                for (var q : questions) {
                    if (q.getScore() != null) {
                        totalScore += q.getScore();
                        scoredQuestions++;
                        scoresByDate.get(dateKey).add(q.getScore());
                        scoresByTopic.get(topic).add(q.getScore());
                    }
                }
            }

            double averageScore = scoredQuestions > 0 ? totalScore / scoredQuestions : 0.0;

            // Build score trends
            var scoreTrends = scoresByDate.entrySet().stream()
                    .map(entry -> com.smartinterviewer.backend.dto.InterviewAnalyticsDTO.ScoreTrend.builder()
                            .date(entry.getKey())
                            .averageScore(entry.getValue().stream()
                                    .mapToDouble(Double::doubleValue).average().orElse(0.0))
                            .sessionCount(entry.getValue().size())
                            .build())
                    .sorted((a, b) -> a.getDate().compareTo(b.getDate()))
                    .collect(java.util.stream.Collectors.toList());

            // Build topic performance
            var topicPerformance = scoresByTopic.entrySet().stream()
                    .map(entry -> com.smartinterviewer.backend.dto.InterviewAnalyticsDTO.TopicPerformance.builder()
                            .topic(entry.getKey())
                            .averageScore(entry.getValue().stream()
                                    .mapToDouble(Double::doubleValue).average().orElse(0.0))
                            .questionCount(questionsByTopic.getOrDefault(entry.getKey(), 0))
                            .sessionCount((int) sessions.stream()
                                    .filter(s -> s.getTargetRole().equals(entry.getKey())).count())
                            .build())
                    .collect(java.util.stream.Collectors.toList());

            return ResponseEntity.ok(com.smartinterviewer.backend.dto.InterviewAnalyticsDTO.builder()
                    .userId(userId)
                    .totalSessions(totalSessions)
                    .averageScore(averageScore)
                    .totalQuestions(totalQuestions)
                    .totalTimeMinutes(totalTimeMinutes)
                    .scoreTrends(scoreTrends)
                    .topicPerformance(topicPerformance)
                    .build());

        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error generating analytics: " + e.getMessage());
        }
    }

    /**
     * Get detailed history for a specific session
     */
    @GetMapping("/history/{sessionId}")
    public ResponseEntity<?> getSessionHistory(@PathVariable Long sessionId) {
        return sessionRepository.findById(sessionId).map(session -> {
            var questions = questionRepository.findBySessionId(sessionId);

            var questionDetails = questions.stream()
                    .map(q -> com.smartinterviewer.backend.dto.InterviewHistoryDTO.QuestionDetail.builder()
                            .questionId(q.getId())
                            .questionText(q.getQuestionText())
                            .userAnswer(q.getUserAnswer())
                            .aiFeedback(q.getAiFeedback())
                            .score(q.getScore())
                            .timestamp(q.getTimestamp())
                            .build())
                    .collect(java.util.stream.Collectors.toList());

            Long durationMinutes = null;
            if (session.getStartedAt() != null && session.getEndedAt() != null) {
                durationMinutes = java.time.Duration.between(
                        session.getStartedAt(), session.getEndedAt()).toMinutes();
            }

            java.util.List<String> preGeneratedQuestions = null;
            if (session.getPreGeneratedQuestionsString() != null
                    && !session.getPreGeneratedQuestionsString().isEmpty()) {
                preGeneratedQuestions = java.util.Arrays
                        .asList(session.getPreGeneratedQuestionsString().split("\\|\\|\\|"));
            }

            return ResponseEntity.ok(com.smartinterviewer.backend.dto.InterviewHistoryDTO.builder()
                    .sessionId(session.getId())
                    .targetRole(session.getTargetRole())
                    .status(session.getStatus())
                    .overallScore(session.getOverallScore())
                    .startedAt(session.getStartedAt())
                    .endedAt(session.getEndedAt())
                    .durationMinutes(durationMinutes)
                    .questions(questionDetails)
                    .preGeneratedQuestions(preGeneratedQuestions)
                    .build());
        }).orElse(ResponseEntity.notFound().build());
    }

    /**
     * Export session as PDF
     */
    @GetMapping("/export/{sessionId}/pdf")
    public ResponseEntity<byte[]> exportSessionPdf(@PathVariable Long sessionId) {
        return sessionRepository.findById(sessionId).map(session -> {
            var questions = questionRepository.findBySessionId(sessionId);

            var questionDetails = questions.stream()
                    .map(q -> com.smartinterviewer.backend.dto.InterviewHistoryDTO.QuestionDetail.builder()
                            .questionId(q.getId())
                            .questionText(q.getQuestionText())
                            .userAnswer(q.getUserAnswer())
                            .aiFeedback(q.getAiFeedback())
                            .score(q.getScore())
                            .timestamp(q.getTimestamp())
                            .build())
                    .collect(java.util.stream.Collectors.toList());

            Long durationMinutes = null;
            if (session.getStartedAt() != null && session.getEndedAt() != null) {
                durationMinutes = java.time.Duration.between(
                        session.getStartedAt(), session.getEndedAt()).toMinutes();
            }

            var history = com.smartinterviewer.backend.dto.InterviewHistoryDTO.builder()
                    .sessionId(session.getId())
                    .targetRole(session.getTargetRole())
                    .status(session.getStatus())
                    .overallScore(session.getOverallScore())
                    .startedAt(session.getStartedAt())
                    .endedAt(session.getEndedAt())
                    .durationMinutes(durationMinutes)
                    .questions(questionDetails)
                    .build();

            byte[] pdfBytes = pdfExportService.generateInterviewReport(history);

            return ResponseEntity.ok()
                    .header("Content-Type", "application/pdf")
                    .header("Content-Disposition", "attachment; filename=interview_" + sessionId + ".pdf")
                    .body(pdfBytes);
        }).orElse(ResponseEntity.notFound().build());
    }

    /**
     * Extract score from AI evaluation text.
     * Expected format: "Score: X/10\nFeedback: ..."
     */
    private Double extractScore(String evaluation) {
        try {
            if (evaluation == null || !evaluation.contains("Score:")) {
                return null;
            }
            // Find "Score: X/10" pattern
            String[] lines = evaluation.split("\n");
            for (String line : lines) {
                if (line.trim().startsWith("Score:")) {
                    // Extract number before "/10"
                    String scorePart = line.substring(line.indexOf(":") + 1).trim();
                    if (scorePart.contains("/")) {
                        String scoreStr = scorePart.substring(0, scorePart.indexOf("/")).trim();
                        return Double.parseDouble(scoreStr);
                    }
                }
            }
        } catch (Exception e) {
            // If parsing fails, return null
            return null;
        }
        return null;
    }

    /**
     * Extract topic/category from question using keyword matching
     */
    private String extractTopic(String question) {
        if (question == null)
            return "General";

        String lowerQuestion = question.toLowerCase();

        // Simple keyword-based topic extraction
        if (lowerQuestion.contains("algorithm") || lowerQuestion.contains("sorting") ||
                lowerQuestion.contains("search")) {
            return "Algorithms";
        } else if (lowerQuestion.contains("database") || lowerQuestion.contains("sql") ||
                lowerQuestion.contains("query")) {
            return "Database";
        } else if (lowerQuestion.contains("oop") || lowerQuestion.contains("object") ||
                lowerQuestion.contains("class")) {
            return "OOP";
        } else if (lowerQuestion.contains("system design") || lowerQuestion.contains("architecture")) {
            return "System Design";
        } else if (lowerQuestion.contains("data structure") || lowerQuestion.contains("array") ||
                lowerQuestion.contains("tree") || lowerQuestion.contains("graph")) {
            return "Data Structures";
        } else if (lowerQuestion.contains("network") || lowerQuestion.contains("http") ||
                lowerQuestion.contains("api")) {
            return "Networking";
        } else {
            return "General";
        }
    }
}
