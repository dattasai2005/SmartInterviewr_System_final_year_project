package com.smartinterviewer.backend.service;

import com.smartinterviewer.backend.dto.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AiService {

    private final String AI_SERVICE_URL = "http://localhost:5000";
    private final RestTemplate restTemplate = new RestTemplate();

    public String generateQuestion(String role, String difficulty, String topic, String resumeContext,
            java.util.List<String> previousQuestions) {
        String url = AI_SERVICE_URL + "/generate-question";
        AiQuestionRequest request = AiQuestionRequest.builder()
                .role(role)
                .difficulty(difficulty)
                .topic(topic)
                .resumeContext(resumeContext)
                .previousQuestions(previousQuestions)
                .build();

        try {
            AiQuestionResponse response = restTemplate.postForObject(url, request, AiQuestionResponse.class);
            return response != null ? response.getQuestion() : "Could not generate question.";
        } catch (Exception e) {
            e.printStackTrace();
            return "Error connecting to AI Brain.";
        }
    }

    // Legacy support
    public String generateQuestion(String role, String difficulty, String topic) {
        return generateQuestion(role, difficulty, topic, null, null);
    }

    public java.util.List<String> generateQuestions(String role, String difficulty, String topic, String resumeContext,
            int count) {
        String url = AI_SERVICE_URL + "/generate-questions";

        java.util.Map<String, Object> request = new java.util.HashMap<>();
        request.put("role", role);
        request.put("difficulty", difficulty);
        request.put("topic", topic);
        request.put("resume_context", resumeContext);
        request.put("count", count);

        try {
            @SuppressWarnings("unchecked")
            java.util.Map<String, Object> response = restTemplate.postForObject(url, request, java.util.Map.class);
            if (response != null && response.containsKey("questions")) {
                Object qObj = response.get("questions");
                if (qObj instanceof java.util.List) {
                    @SuppressWarnings("unchecked")
                    java.util.List<String> questionsList = (java.util.List<String>) qObj;
                    return questionsList;
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
            System.err.println("Error connecting to AI Brain for multiple questions.");
        }

        return java.util.Arrays.asList(
                "Could you tell me a little bit about your background and experience?",
                "What is your strongest technical skill?",
                "Can you describe a challenging project you've worked on?",
                "How do you handle difficult technical problems?",
                "What are your career goals?");
    }

    public String parseResume(MultipartFile file) {
        String url = AI_SERVICE_URL + "/parse-resume";

        try {
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", file.getResource());

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

            // reusing AiTranscriptionResponse since it has a "text" field, or create a new
            // DTO
            AiTranscriptionResponse response = restTemplate.postForObject(url, requestEntity,
                    AiTranscriptionResponse.class);

            if (response != null && response.getText() != null) {
                return response.getText();
            } else if (response != null && response.getError() != null) {
                return "Resume Parsing Error: " + response.getError();
            }
            return "Resume parsing failed.";
        } catch (Exception e) {
            e.printStackTrace();
            return "Error connecting to AI Brain for Resume Parsing: " + e.getMessage();
        }
    }

    public String evaluateAnswer(String question, String answer, String role) {
        String url = AI_SERVICE_URL + "/evaluate-answer";
        AiEvaluationRequest request = AiEvaluationRequest.builder()
                .question(question)
                .answer(answer)
                .role(role)
                .build();

        try {
            AiEvaluationResponse response = restTemplate.postForObject(url, request, AiEvaluationResponse.class);
            return response != null ? response.getEvaluation() : "Could not evaluate answer.";
        } catch (Exception e) {
            e.printStackTrace();
            return "Error connecting to AI Brain.";
        }
    }

    public String transcribeAudio(MultipartFile file) {
        String url = AI_SERVICE_URL + "/transcribe";

        try {
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", file.getResource());

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

            AiTranscriptionResponse response = restTemplate.postForObject(url, requestEntity,
                    AiTranscriptionResponse.class);

            if (response != null && response.getText() != null) {
                return response.getText();
            } else if (response != null && response.getError() != null) {
                return "Transcription Error: " + response.getError();
            }
            return "Transcription failed.";
        } catch (Exception e) {
            e.printStackTrace();
            return "Error connecting to AI Ears: " + e.getMessage();
        }
    }
}
