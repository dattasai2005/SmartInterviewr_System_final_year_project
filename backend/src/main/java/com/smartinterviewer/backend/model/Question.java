package com.smartinterviewer.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "questions")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "session_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private InterviewSession session;

    @Column(nullable = false, length = 1000)
    private String questionText;

    @Column(length = 2000)
    private String userAnswer;

    @Column(length = 2000)
    private String aiFeedback;

    private Double score;

    private String difficulty; // "Easy", "Medium", "Hard"

    private Long responseTime; // Time taken to answer in milliseconds

    private String topic; // Extracted topic/category

    private LocalDateTime timestamp;

    @PrePersist
    protected void onCreate() {
        timestamp = LocalDateTime.now();
    }
}
