package com.smartinterviewer.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AiQuestionRequest {
    private String role;
    private String difficulty;
    private String topic;
    private String resumeContext;
    private List<String> previousQuestions;
}
