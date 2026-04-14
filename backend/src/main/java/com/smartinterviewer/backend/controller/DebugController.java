package com.smartinterviewer.backend.controller;

import com.smartinterviewer.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/debug")
public class DebugController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.smartinterviewer.backend.repository.InterviewSessionRepository sessionRepository;

    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers() {
        // SECURITY WARNING: This is for debugging only. Remove in production.
        return ResponseEntity.ok(userRepository.findAll());
    }

    @GetMapping("/sessions")
    public ResponseEntity<?> getAllSessions() {
        // SECURITY WARNING: This is for debugging only. Remove in production.
        return ResponseEntity.ok(sessionRepository.findAll());
    }
}
