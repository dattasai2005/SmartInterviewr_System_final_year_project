package com.smartinterviewer.backend.controller;

import com.smartinterviewer.backend.model.InterviewSession;
import com.smartinterviewer.backend.model.User;
import com.smartinterviewer.backend.repository.InterviewSessionRepository;
import com.smartinterviewer.backend.repository.UserRepository;
import com.smartinterviewer.backend.service.AiService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import java.util.Optional;
import java.util.Map;
import java.util.List;
import java.util.Arrays;

@ExtendWith(MockitoExtension.class)
public class InterviewControllerTest {

    @Mock
    private InterviewSessionRepository sessionRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AiService aiService;

    // Added the missing DifficultyService mock, required by the controller
    @Mock
    private com.smartinterviewer.backend.service.DifficultyService difficultyService;

    @Mock
    private com.smartinterviewer.backend.repository.QuestionRepository questionRepository;

    @Mock
    private com.smartinterviewer.backend.service.ResumeService resumeService;

    @Mock
    private com.smartinterviewer.backend.service.CodeExecutionService codeExecutionService;

    @InjectMocks
    private InterviewController interviewController;

    @Test
    public void testStartInterview() {
        User user = new User();
        user.setId(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        when(aiService.generateQuestion(eq("Developer"), eq("Medium"), eq("General"), isNull(), anyList()))
                .thenReturn("Q1");

        // Mock save
        when(sessionRepository.save(any(InterviewSession.class))).thenReturn(new InterviewSession());

        ResponseEntity<?> response = interviewController.startInterview("1", "Developer", null);

        assertNotNull(response);
        assertEquals(200, response.getStatusCodeValue());

        @SuppressWarnings("unchecked")
        Map<String, Object> body = (Map<String, Object>) response.getBody();
        assertNotNull(body);
        assertEquals("Q1", body.get("firstQuestion"));

        @SuppressWarnings("unchecked")
        List<String> questions = (List<String>) body.get("questions");
        assertNotNull(questions);
        assertEquals(1, questions.size());
    }
}
