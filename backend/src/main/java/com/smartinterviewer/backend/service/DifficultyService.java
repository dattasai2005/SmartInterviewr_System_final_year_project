package com.smartinterviewer.backend.service;

import com.smartinterviewer.backend.model.Question;
import com.smartinterviewer.backend.repository.QuestionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class DifficultyService {

    @Autowired
    private QuestionRepository questionRepository;

    /**
     * Calculate adaptive difficulty based on recent performance
     * 
     * @param sessionId The interview session ID
     * @return "Easy", "Medium", or "Hard"
     */
    public String calculateAdaptiveDifficulty(Long sessionId) {
        List<Question> recentQuestions = questionRepository.findBySessionId(sessionId);

        if (recentQuestions.isEmpty()) {
            return "Medium"; // Start with medium difficulty
        }

        Question lastQuestion = recentQuestions.get(recentQuestions.size() - 1);
        String lastDifficulty = lastQuestion.getDifficulty() != null ? lastQuestion.getDifficulty() : "Medium";
        // If a question was skipped, it will have a very low score (0)
        double lastScore = lastQuestion.getScore() != null ? lastQuestion.getScore() : 5.0;

        // Adaptive Step-Down logic (User skips or scores poorly)
        if (lastScore < 4.0) {
            if ("Hard".equals(lastDifficulty))
                return "Medium";
            if ("Medium".equals(lastDifficulty))
                return "Easy";
            return "Easy"; // Stay easy
        }

        // Adaptive Step-Up logic (User is doing very well)
        if (lastScore >= 8.0) {
            if ("Easy".equals(lastDifficulty))
                return "Medium";
            if ("Medium".equals(lastDifficulty))
                return "Hard";
            return "Hard"; // Stay hard
        }

        // Maintain current difficulty
        return lastDifficulty;
    }

    /**
     * Get difficulty level for display
     */
    public String getDifficultyLabel(String difficulty) {
        if (difficulty == null)
            return "Medium";
        return switch (difficulty) {
            case "Easy" -> "⭐ Easy";
            case "Medium" -> "⭐⭐ Medium";
            case "Hard" -> "⭐⭐⭐ Hard";
            default -> "⭐⭐ Medium";
        };
    }
}
