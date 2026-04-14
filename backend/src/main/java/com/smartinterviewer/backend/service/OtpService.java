package com.smartinterviewer.backend.service;

import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Service
public class OtpService {

    private final Map<String, String> otpStorage = new ConcurrentHashMap<>();
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(1);
    private static final int OTP_VALIDITY_MINUTES = 5;

    public String generateOtp(String email) {
        String otp = String.format("%06d", new Random().nextInt(999999));
        otpStorage.put(email, otp);

        // Schedule cleanup
        scheduler.schedule(() -> otpStorage.remove(email), OTP_VALIDITY_MINUTES, TimeUnit.MINUTES);

        return otp;
    }

    public boolean validateOtp(String email, String otp) {
        String storedOtp = otpStorage.get(email);

        System.out.println("DEBUG: Validating OTP for email: '" + email + "'");
        System.out.println("DEBUG: Received OTP: '" + otp + "'");
        System.out.println("DEBUG: Stored OTP:   '" + storedOtp + "'");

        if (storedOtp != null && storedOtp.equals(otp)) {
            otpStorage.remove(email); // Invalidate after use
            System.out.println("DEBUG: OTP Validated Successfully!");
            return true;
        }
        System.out.println("DEBUG: OTP Validation Failed!");
        return false;
    }
}
