import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

interface FaceDetectionResult {
    faceCount: number;
    violation: boolean;
    violationType: string | null;
    attentionScore: number;
}

export function useWebcamProctoring(onViolation: (message: string, type: string) => void) {
    const [isWebcamActive, setIsWebcamActive] = useState(false);
    const [faceDetected, setFaceDetected] = useState(true);
    const [faceCount, setFaceCount] = useState(0);
    const [attentionScore, setAttentionScore] = useState(1.0);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const intervalRef = useRef<number | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    // Start webcam
    const startWebcam = useCallback(async () => {
        // If already active or stream exists, just reattach if video player missed it
        if (isWebcamActive || streamRef.current) {
            if (videoRef.current && !videoRef.current.srcObject && streamRef.current) {
                videoRef.current.srcObject = streamRef.current;
                videoRef.current.play().catch(e => console.error("Webcam play error:", e));
            }
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 640, height: 480 }
            });

            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.play().catch(e => console.error("Webcam play error:", e));
            }
            setIsWebcamActive(true);
            startFaceDetection();
        } catch (error) {
            console.error('Webcam access denied:', error);
            onViolation('Webcam access is required for proctoring', 'webcam_denied');
        }
    }, [isWebcamActive, onViolation]);

    // AI-powered face detection using backend service
    const detectFaceWithAI = useCallback(async () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        if (canvas.width === 0 || canvas.height === 0) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 0.8);

        try {
            const response = await axios.post<FaceDetectionResult>('http://localhost:5000/detect-faces', {
                image: imageData
            });

            const { faceCount: detectedFaces, violation, violationType, attentionScore: score } = response.data;

            setFaceCount(detectedFaces);
            setAttentionScore(score);

            if (violation && violationType) {
                setFaceDetected(false);
                const violationMessages: Record<string, string> = {
                    'no_face': 'No face detected - please stay in frame',
                    'multiple_faces': 'Multiple faces detected - only you should be visible',
                    'looking_away': 'Please look at the screen - attention required',
                    'detection_error': 'Face detection error - please ensure good lighting',
                    'system_error': 'Proctoring system error'
                };
                const message = violationMessages[violationType] || 'Proctoring violation detected';
                onViolation(message, violationType);
            } else {
                setFaceDetected(true);
            }
        } catch (_error) {
            // AI service down - use basic fallback, no crash
            detectFaceBasic();
        }
    }, [onViolation]);

    // Fallback: Simple face detection using basic image analysis
    const detectFaceBasic = () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        if (canvas.width === 0 || canvas.height === 0) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        let brightPixels = 0;
        const totalPixels = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2];
            if (r > 95 && g > 40 && b > 20 && r > g && r > b) brightPixels++;
        }

        const faceRatio = brightPixels / totalPixels;
        // Relaxed threshold: 3% instead of 5% to reduce false no-face alerts
        if (faceRatio < 0.03) {
            setFaceDetected(false);
            setFaceCount(0);
            onViolation('No face detected - please stay in frame', 'no_face');
        } else {
            setFaceDetected(true);
            setFaceCount(1);
        }
    };

    const startFaceDetection = () => {
        if (intervalRef.current) {
            window.clearInterval(intervalRef.current);
        }
        // Check every 5 seconds using AI detection
        intervalRef.current = window.setInterval(() => {
            detectFaceWithAI();
        }, 5000);
    };

    const stopWebcam = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }

        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }

        setIsWebcamActive(false);

        if (intervalRef.current) {
            window.clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    }, []);

    useEffect(() => {
        return () => {
            stopWebcam();
        };
    }, [stopWebcam]);

    return {
        isWebcamActive,
        faceDetected,
        faceCount,
        attentionScore,
        videoRef,
        canvasRef,
        startWebcam,
        stopWebcam
    };
}
