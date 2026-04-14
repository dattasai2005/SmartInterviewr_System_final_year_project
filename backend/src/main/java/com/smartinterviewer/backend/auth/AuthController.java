package com.smartinterviewer.backend.auth;

import com.smartinterviewer.backend.dto.LoginRequest;
import com.smartinterviewer.backend.dto.RegisterRequest;
import com.smartinterviewer.backend.model.Role;
import com.smartinterviewer.backend.model.User;
import com.smartinterviewer.backend.repository.UserRepository;
import com.smartinterviewer.backend.service.EmailService;
import com.smartinterviewer.backend.service.OtpService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EmailService emailService;

    @Autowired
    private OtpService otpService;

    @Autowired
    private com.smartinterviewer.backend.service.AiService aiService;

    // --- REGISTRATON WITH OTP ---

    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        if (email == null || email.trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Email is required");
        }
        email = email.trim();

        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            return ResponseEntity.badRequest().body("Email already exists");
        }
        String otp = otpService.generateOtp(email);
        emailService.sendSimpleEmail(email, "Smart Interviewer - Verify Email", "Your OTP is: " + otp);
        return ResponseEntity.ok("OTP sent to email");
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String otp = request.get("otp");
        if (email != null)
            email = email.trim();

        boolean isValid = otpService.validateOtp(email, otp);
        if (isValid) {
            return ResponseEntity.ok("OTP verified");
        }
        return ResponseEntity.badRequest().body("Invalid OTP");
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        // Here we assume OTP was verified on client side before calling this.

        if (userRepository.findByEmailIgnoreCase(request.getEmail().trim()).isPresent()) {
            return ResponseEntity.badRequest().body("Email already exists");
        }
        if (userRepository.findByUsernameIgnoreCase(request.getUsername().trim()).isPresent()) {
            return ResponseEntity.badRequest().body("Username already exists");
        }
        User user = User.builder()
                .name(request.getName())
                .username(request.getUsername().trim())
                .email(request.getEmail().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole() != null && request.getRole().equalsIgnoreCase("FACULTY") ? Role.FACULTY
                        : Role.CANDIDATE)
                .build();
        userRepository.save(user);
        return ResponseEntity.ok(user);
    }

    // --- FORGOT PASSWORD ---

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> request) {
        String identifier = request.get("email");
        if (identifier == null || identifier.trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Email or Username is required");
        }

        String cleanIdentifier = identifier.trim();
        System.out.println("Forgot Password Lookup: Searching for '" + cleanIdentifier + "'");

        // Try direct lookup by email first (Case Insensitive)
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(cleanIdentifier);

        // If not found, try by username (Case Insensitive)
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByUsernameIgnoreCase(cleanIdentifier);
        }

        if (userOpt.isEmpty()) {
            System.out.println("Forgot Password: User not found for identifier: '" + cleanIdentifier + "'");
            return ResponseEntity.badRequest().body("User not found");
        }

        User user = userOpt.get();
        String email = user.getEmail();
        System.out.println("Forgot Password: Found user " + user.getUsername() + ", sending OTP to " + email);

        String otp = otpService.generateOtp(email);
        emailService.sendSimpleEmail(email, "Smart Interviewer - Reset Password", "Your password reset OTP is: " + otp);
        return ResponseEntity.ok("OTP sent to registered email");
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> request) {
        String identifier = request.get("email"); // This might be email OR username
        String otp = request.get("otp");
        String newPassword = request.get("newPassword");

        if (identifier != null)
            identifier = identifier.trim();

        // 1. Resolve to User using Case Insensitive lookup
        Optional<User> userOpt = userRepository.findByEmailIgnoreCase(identifier);

        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByUsernameIgnoreCase(identifier);
        }

        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body("User not found");
        }
        User user = userOpt.get();
        String email = user.getEmail(); // The actual key used in OTP service

        // 2. Validate using the EMAIL
        if (otpService.validateOtp(email, otp)) {
            user.setPassword(passwordEncoder.encode(newPassword));
            userRepository.save(user);
            return ResponseEntity.ok("Password reset successfully");
        }
        return ResponseEntity.badRequest().body("Invalid or expired OTP");
    }

    // --- LOGIN ---

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        // identifier can be email or username
        Optional<User> user = userRepository.findByEmailOrUsername(request.getIdentifier(), request.getIdentifier());
        if (user.isPresent() && passwordEncoder.matches(request.getPassword(), user.get().getPassword())) {
            user.get().setPassword(null); // content safety
            return ResponseEntity.ok(user.get());
        }
        return ResponseEntity.status(401).body("Invalid credentials");
    }

    @PutMapping("/profile/{id}")
    public ResponseEntity<?> updateProfile(@PathVariable Long id, @RequestBody RegisterRequest request) {
        return userRepository.findById(id).map(user -> {
            if (!user.getUsername().equals(request.getUsername())
                    && userRepository.findByUsername(request.getUsername()).isPresent()) {
                return ResponseEntity.badRequest().body("Username taken");
            }
            user.setName(request.getName());
            user.setUsername(request.getUsername());
            userRepository.save(user);
            return ResponseEntity.ok(user);
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/upload-resume/{userId}")
    public ResponseEntity<?> uploadResume(@PathVariable Long userId,
            @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        return userRepository.findById(userId).map(user -> {
            try {
                // Call AI Service to parse resume
                // We need to inject AiService here
                // For now, let's assume valid file
                String parsedText = aiService.parseResume(file);

                user.setResumeText(parsedText);
                user.setResumeFilename(file.getOriginalFilename());
                userRepository.save(user);

                return ResponseEntity.ok(Map.of("message", "Resume uploaded and parsed successfully", "filename",
                        file.getOriginalFilename()));
            } catch (Exception e) {
                return ResponseEntity.status(500).body("Failed to process resume: " + e.getMessage());
            }
        }).orElse(ResponseEntity.notFound().build());
    }
}
