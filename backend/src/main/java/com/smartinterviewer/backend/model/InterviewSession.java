package com.smartinterviewer.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Entity
@Table(name = "interview_sessions")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InterviewSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String targetRole; // e.g., "Software Developer", "HR"

    private String status; // "IN_PROGRESS", "COMPLETED", "TERMINATED"

    private Double overallScore;

    private LocalDateTime startedAt;
    private LocalDateTime endedAt;

    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL)
    private List<Question> questions;

    @Column(columnDefinition = "TEXT")
    private String resumeContext;

    @Column(columnDefinition = "TEXT")
    private String preGeneratedQuestionsString;

    private Integer violationCount = 0;

    @PrePersist
    protected void onCreate() {
        startedAt = LocalDateTime.now();
        status = "IN_PROGRESS";
    }
}
