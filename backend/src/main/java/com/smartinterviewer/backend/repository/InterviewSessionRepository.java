package com.smartinterviewer.backend.repository;

import com.smartinterviewer.backend.model.InterviewSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InterviewSessionRepository extends JpaRepository<InterviewSession, Long> {
    List<InterviewSession> findByUser_Id(Long userId);
}
