package com.smartinterviewer.backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final String AI_SERVICE_URL = "http://localhost:5000";
    private final RestTemplate restTemplate = new RestTemplate();

    @PostMapping("/generate-question")
    public ResponseEntity<?> generateQuestion(@RequestBody Map<String, Object> payload) {
        try {
            ResponseEntity<Object> response = restTemplate.postForEntity(
                    AI_SERVICE_URL + "/generate-question",
                    payload,
                    Object.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error communicating with AI Service: " + e.getMessage());
        }
    }

    @PostMapping("/evaluate-answer")
    public ResponseEntity<?> evaluateAnswer(@RequestBody Map<String, Object> payload) {
        try {
            ResponseEntity<Object> response = restTemplate.postForEntity(
                    AI_SERVICE_URL + "/evaluate-answer",
                    payload,
                    Object.class);
            return ResponseEntity.ok(response.getBody());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error communicating with AI Service: " + e.getMessage());
        }
    }
}
