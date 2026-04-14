package com.smartinterviewer.backend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.client.RestTemplate;
import java.util.Map;
import java.util.List;
import java.util.Arrays;
import java.lang.reflect.Field;

@ExtendWith(MockitoExtension.class)
public class AiServiceTest {

    @Mock
    private RestTemplate restTemplate;

    @InjectMocks
    private AiService aiService;

    @Test
    public void testGenerateQuestions() throws Exception {
        // Since RestTemplate is initialized inside AiService, we need to inject the
        // mock using reflection
        Field restTemplateField = AiService.class.getDeclaredField("restTemplate");
        restTemplateField.setAccessible(true);
        restTemplateField.set(aiService, restTemplate);

        Map<String, Object> mockResponse = Map.of("questions", Arrays.asList("Q1", "Q2"));
        // Need to use any(Class.class) or eq(Map.class) properly
        when(restTemplate.postForObject(anyString(), any(), eq(Map.class))).thenReturn(mockResponse);

        List<String> questions = aiService.generateQuestions("Software Developer", "Medium", "Java", null, 2);

        assertNotNull(questions);
        assertEquals(2, questions.size());
        assertEquals("Q1", questions.get(0));
    }
}
