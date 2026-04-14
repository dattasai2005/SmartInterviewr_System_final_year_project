package com.smartinterviewer.backend.controller;

import com.smartinterviewer.backend.model.InterviewSession;
import com.smartinterviewer.backend.model.ObserverAccess;
import com.smartinterviewer.backend.model.Notification;
import com.smartinterviewer.backend.model.Role;
import com.smartinterviewer.backend.model.User;
import com.smartinterviewer.backend.repository.InterviewSessionRepository;
import com.smartinterviewer.backend.repository.NotificationRepository;
import com.smartinterviewer.backend.repository.ObserverAccessRepository;
import com.smartinterviewer.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/faculty")
public class FacultyController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ObserverAccessRepository observerAccessRepository;

    @Autowired
    private InterviewSessionRepository sessionRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    // Student grants access to a Faculty member by Email
    @PostMapping("/grant-access")
    public ResponseEntity<?> grantAccess(@RequestBody Map<String, String> payload) {
        String studentIdStr = payload.get("studentId");
        String facultyEmail = payload.get("facultyEmail");

        if (studentIdStr == null || facultyEmail == null) {
            return ResponseEntity.badRequest().body("Student ID and Faculty Email required");
        }

        Long studentId = Long.parseLong(studentIdStr);
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        Optional<User> facultyOpt = userRepository.findByEmailIgnoreCase(facultyEmail.trim());
        if (facultyOpt.isEmpty()) {
            return ResponseEntity.badRequest().body("Faculty user not found with email: " + facultyEmail);
        }

        User faculty = facultyOpt.get();
        if (faculty.getRole() != Role.FACULTY) {
            return ResponseEntity.badRequest().body("The user with this email is not a registered Faculty member.");
        }

        // Check if already exists (any status) - if rejected, maybe allow re-request?
        // For now block duplicates.
        // Enforce Single Active Mentor Rule
        List<ObserverAccess> existingAccesses = observerAccessRepository.findByStudent(student);
        for (ObserverAccess acc : existingAccesses) {
            if ("PENDING".equalsIgnoreCase(acc.getStatus()) || "APPROVED".equalsIgnoreCase(acc.getStatus())) {
                return ResponseEntity.badRequest().body(
                        "You already have an active (Pending or Approved) Faculty Mentor. You cannot add another.");
            }
        }

        // Check determines if specific pair exists, though the above covers it, this
        // explicit check is fine/redundant but harmless
        if (observerAccessRepository.findByStudentAndFaculty(student, faculty).isPresent()) {
            return ResponseEntity.badRequest().body("Request already sent to this Faculty member.");
        }

        ObserverAccess access = ObserverAccess.builder()
                .student(student)
                .faculty(faculty)
                .grantedAt(LocalDateTime.now())
                .status("PENDING")
                .build();

        observerAccessRepository.save(access);

        // Notify Faculty
        Notification notification = Notification.builder()
                .recipient(faculty)
                .message("New access request from student: " + student.getName())
                .createdAt(LocalDateTime.now())
                .isRead(false)
                .build();
        notificationRepository.save(notification);

        return ResponseEntity.ok("Access request sent to " + faculty.getName());
    }

    // Faculty responds to access request
    @PostMapping("/respond")
    public ResponseEntity<?> respondToRequest(@RequestBody Map<String, String> payload) {
        String studentIdStr = payload.get("studentId");
        String facultyIdStr = payload.get("facultyId");
        String action = payload.get("action"); // APPROVE or REJECT

        if (studentIdStr == null || facultyIdStr == null || action == null) {
            return ResponseEntity.badRequest().body("Missing required parameters");
        }

        User student = userRepository.findById(Long.parseLong(studentIdStr)).orElseThrow();
        User faculty = userRepository.findById(Long.parseLong(facultyIdStr)).orElseThrow();

        ObserverAccess access = observerAccessRepository.findByStudentAndFaculty(student, faculty)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        if ("APPROVE".equalsIgnoreCase(action)) {
            access.setStatus("APPROVED");
        } else if ("REJECT".equalsIgnoreCase(action)) {
            // simpler to just delete for rejection so they can re-request or just mark
            // rejected
            access.setStatus("REJECTED");
        } else {
            return ResponseEntity.badRequest().body("Invalid action");
        }

        observerAccessRepository.save(access);

        // Notify Student
        String statusMsg = "APPROVED".equalsIgnoreCase(action) ? "approved" : "rejected";
        Notification notification = Notification.builder()
                .recipient(student)
                .message("Your access request to " + faculty.getName() + " has been " + statusMsg + ".")
                .createdAt(LocalDateTime.now())
                .isRead(false)
                .build();
        notificationRepository.save(notification);
        return ResponseEntity.ok("Request updated successfully");
    }

    // Student fetches their mentors/access requests
    @GetMapping("/my-mentors")
    public ResponseEntity<?> getMyMentors(@RequestParam Long studentId) {
        User student = userRepository.findById(studentId).orElseThrow(() -> new RuntimeException("Student not found"));
        List<ObserverAccess> accessList = observerAccessRepository.findByStudent(student);
        return ResponseEntity.ok(accessList);
    }

    // Faculty gets list of all students monitoring them
    @GetMapping("/students")
    public ResponseEntity<?> getMyStudents(@RequestParam Long facultyId) {
        User faculty = userRepository.findById(facultyId)
                .orElseThrow(() -> new RuntimeException("Faculty not found"));

        List<ObserverAccess> accessList = observerAccessRepository.findByFaculty(faculty);
        return ResponseEntity.ok(accessList);
    }

    // Faculty fetches specific student stats/sessions
    @GetMapping("/student/{studentId}/sessions")
    public ResponseEntity<?> getStudentSessions(@PathVariable Long studentId, @RequestParam Long facultyId) {
        User student = userRepository.findById(studentId).orElseThrow(() -> new RuntimeException("Student not found"));
        User faculty = userRepository.findById(facultyId).orElseThrow(() -> new RuntimeException("Faculty not found"));

        Optional<ObserverAccess> access = observerAccessRepository.findByStudentAndFaculty(student, faculty);
        if (access.isEmpty() || !"APPROVED".equalsIgnoreCase(access.get().getStatus())) {
            return ResponseEntity.status(403).body("You do not have access to view this student's data. Status: "
                    + (access.map(ObserverAccess::getStatus).orElse("NONE")));
        }

        List<InterviewSession> sessions = sessionRepository.findByUser_Id(studentId);
        return ResponseEntity.ok(sessions);
    }
}
