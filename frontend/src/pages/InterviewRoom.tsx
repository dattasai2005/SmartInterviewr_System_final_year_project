import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Send, Loader2, Volume2, Code, Layout as LayoutIcon, Play, AlertCircle, Clock, Volume1, AlertTriangle, VolumeX, ChevronDown, Terminal, ShieldAlert } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/Avatar';
import { AudioWaveform } from '../components/AudioWaveform';
import { useMediaStream } from '../hooks/useMediaStream';
import { useTTS } from '../hooks/useTTS';
import { useWebcamProctoring } from '../hooks/useWebcamProctoring';
import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { executeCode, getDefaultCode } from '../utils/codeExecutor';

// Code Editor Imports
import Editor from 'react-simple-code-editor';

export function InterviewRoom() {
    const { id } = useParams(); // Session ID
    const navigate = useNavigate();
    const location = useLocation();
    useAuth();
    const { camOn, toggleCam } = useMediaStream();
    const { speak, isSpeaking, cancel: cancelSpeech, setVolume: setTTSVolume, unlockAudio } = useTTS();

    // Proctoring State
    const [violationCount, setViolationCount] = useState(0);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [showWarningModal, setShowWarningModal] = useState(false);
    const [warningMessage, setWarningMessage] = useState('');

    const lastViolationTimeRef = useRef<number>(0);
    const interviewStartTimeRef = useRef<number>(Date.now());

    // Define handleViolation before using it in useWebcamProctoring
    const handleViolation = useCallback((message: string, type?: string) => {
        const now = Date.now();
        // 15 second grace period at the start of interview
        if (now - interviewStartTimeRef.current < 15000) return;

        // 10 second cool-down between multiple violations
        if (now - lastViolationTimeRef.current < 10000) return;

        lastViolationTimeRef.current = now;

        setViolationCount(prev => {
            if (prev >= 3) return prev;
            const newCount = prev + 1;
            setWarningMessage(message);
            setShowWarningModal(true);
            if (type) {
                console.log(`Proctoring violation: ${type} - ${message}`);
            }
            return newCount;
        });
    }, []);

    const {
        isWebcamActive,
        faceDetected,
        videoRef,
        canvasRef,
        startWebcam,
        stopWebcam
        // Note: These are available for webcam proctoring UI integration
        // Currently using existing Webcam component, but these can be used for AI-powered proctoring display
    } = useWebcamProctoring(handleViolation);

    // Pre-flight State - must be declared BEFORE the webcam useEffect that references it
    const [isInterviewStarted, setIsInterviewStarted] = useState(false);

    // Control Webcam - only start after interview begins to respect Pre-flight screen
    useEffect(() => {
        if (camOn && isInterviewStarted) {
            startWebcam();
        } else if (!camOn) {
            stopWebcam();
        }
    }, [camOn, isInterviewStarted, startWebcam, stopWebcam]);

    // Config
    const API_URL = 'http://localhost:8080/api';
    const SILENCE_THRESHOLD_MS = 2500; // Reduced from 7000 for faster auto-submission
    const NO_SPEECH_TIMEOUT_MS = 30000;
    const VOICE_VOLUME_THRESHOLD = 0.05; // Increased from 0.02 to prevent noise triggers

    const [messages, setMessages] = useState<any[]>([
        { sender: 'AI', text: "Hello! I am your AI interviewer today. Connecting to the brain..." }
    ]);
    const [currentQuestion, setCurrentQuestion] = useState<string>('');
    const [currentDifficulty, setCurrentDifficulty] = useState<string>('Medium');
    const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
    const [userAnswer, setUserAnswer] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Code Editor State
    const [isCodeMode, setIsCodeMode] = useState(false);
    const [code, setCode] = useState<string>("// Write your code here...\nfunction solution() {\n  \n}");

    // Recording & VAD State
    const [isRecording, setIsRecording] = useState(false);
    const [statusText, setStatusText] = useState('Connecting...');

    // State for New Features
    const [questionsQueue, setQuestionsQueue] = useState<string[]>([]);
    const [questionCount, setQuestionCount] = useState(1);
    const [totalQuestions] = useState(5); // Configurable limit
    const [sessionTime, setSessionTime] = useState(0);
    const [questionTime, setQuestionTime] = useState(0);
    const [connectionStatus, setConnectionStatus] = useState({ backend: true, ai: true });
    const [, setScore] = useState<number | null>(null);
    const [, setHistory] = useState<any[]>([]); // QA History

    // Audio/TTS State
    const [volume, setVolume] = useState(1.0);
    // const [noiseLevel, setNoiseLevel] = useState(0); // Unused
    const [isNoiseWarning, setIsNoiseWarning] = useState(false);

    // Code Execution State
    const [language, setLanguage] = useState('javascript');
    const [output, setOutput] = useState<string>('');
    const [isExecuting, setIsExecuting] = useState(false);
    const [isConsoleOpen, setIsConsoleOpen] = useState(true);



    const LANGUAGES = [
        { id: 'javascript', name: 'JavaScript' },
        { id: 'python', name: 'Python' },
        { id: 'java', name: 'Java' },
        { id: 'cpp', name: 'C++' }
    ];

    // VAD & Media Refs
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const vadIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const recognitionRef = useRef<any>(null);

    // VAD Timing Refs
    const lastSpeechTimeRef = useRef<number>(0);
    const speechStartTimeRef = useRef<number>(0);
    const hasSpokenRef = useRef<boolean>(false);

    // ... (existing refs)
    const answerStartTimeRef = useRef<number>(0);
    const isSkippingRef = useRef<boolean>(false); // Bypass transcription pipeline on skip
    const isManualSubmitRef = useRef<boolean>(false); // Bypass transcription on manual send

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const stopRecording = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
        }
        if (recognitionRef.current) {
            recognitionRef.current.onresult = null;
            try { recognitionRef.current.stop(); } catch (e) { /* ignore */ }
        }
        setIsRecording(false);
        if (vadIntervalRef.current) {
            clearInterval(vadIntervalRef.current);
            vadIntervalRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
    }, []);

    const handleSendAnswer = async (manualText?: string) => {
        let textToSend = manualText || userAnswer;
        if (!textToSend.trim() && !manualText) return; // Allow empty if manual skip logic triggers it? No, needs text.

        // SKIP LOGIC: Check for "I don't know" phrases
        const lowerText = textToSend.toLowerCase().trim();
        const skipPhrases = ["i don't know", "i do not know", "skip question", "pass question", "no idea", "next question"];
        const isSkip = skipPhrases.some(phrase => lowerText.includes(phrase)) || lowerText === "skip" || lowerText === "pass";

        if (isSkip) {
            textToSend = "I don't know the answer to this question. Please skip it.";
            // Optionally set a flag/score to 0 immediately? Backend handles evaluation.
        }

        if (!id) return;

        // Calculate response time
        const responseTime = Date.now() - questionStartTime;

        setUserAnswer('');
        setMessages(prev => [...prev, { sender: 'You', text: textToSend }]);
        setLoading(true);
        setStatusText('Evaluating...');

        // If recording is active during a manual click, we cancel whisper transcription to avoid a duplicate submisison
        if (isRecording) {
            isManualSubmitRef.current = true;
        }
        stopRecording();

        try {
            // FIRE BACKGROUND EVALUATION
            axios.post(`${API_URL}/interviews/${id}/answer`, {
                question: currentQuestion,
                answer: textToSend,
                responseTime: responseTime,
                difficulty: currentDifficulty
            }).then(evalRes => {
                const { evaluation } = evalRes.data;
                const scoreMatch = evaluation.match(/Score:\s*(\d+(\.\d+)?)\/10/);
                const newScore = scoreMatch ? parseFloat(scoreMatch[1]) : null;
                setScore(newScore);

                const newHistoryItem = {
                    question: currentQuestion,
                    answer: textToSend,
                    score: newScore || 0,
                    timestamp: new Date().toLocaleTimeString(),
                    feedback: evaluation,
                    difficulty: currentDifficulty,
                    responseTimeSeconds: Math.round(responseTime / 1000)
                };
                setHistory(prev => [newHistoryItem, ...prev]);
            }).catch(e => console.error("Evaluation failed", e));

            // Check if interview should end
            if (questionCount >= totalQuestions) {
                setStatusText('Interview Complete!');
                setMessages(prev => [...prev, {
                    sender: 'System',
                    text: `🎉 Congratulations! You've completed the interview. Thank you for your time!`
                }]);

                try {
                    await axios.post(`${API_URL}/interviews/${id}/end`, {
                        status: 'COMPLETED',
                        violationCount: violationCount
                    });
                } catch (error) {
                    console.error('Error ending interview:', error);
                }

                setTimeout(() => {
                    navigate('/history');
                }, 3000);
                return;
            }

            // IMMEDIATELY GET NEXT QUESTION from Queue
            let nextQ = "";
            let nextDifficulty = currentDifficulty;

            let currentQueue = questionsQueue;

            if (!currentQueue || currentQueue.length <= questionCount) {
                try {
                    const historyRes = await axios.get(`${API_URL}/interviews/history/${id}`);
                    const updatedGenerated = historyRes.data.preGeneratedQuestions;
                    if (updatedGenerated && updatedGenerated.length > questionCount) {
                        currentQueue = updatedGenerated;
                        setQuestionsQueue(updatedGenerated);
                    }
                } catch (e) {
                    console.error("Failed to load background questions", e);
                }
            }

            if (currentQueue && currentQueue.length > questionCount) {
                nextQ = currentQueue[questionCount]; // 0-indexed, so count=1 gets index 1 (the 2nd question)
            } else {
                // Fallback
                const fallbackQuestions = [
                    "Can you walk me through how you approach debugging a challenging bug in your code?",
                    "What software development methodologies have you worked with?",
                    "Describe a project you're proud of.",
                    "How do you ensure code quality?"
                ];
                nextQ = fallbackQuestions[Math.floor(Math.random() * fallbackQuestions.length)];
            }

            // Update Question State
            setCurrentQuestion(nextQ);
            setCurrentDifficulty(nextDifficulty);
            setQuestionStartTime(Date.now());
            setQuestionCount(prev => prev + 1);
            setQuestionTime(0);

            setMessages(prev => [...prev, { sender: 'AI', text: nextQ }]);


        } catch (error) {
            setMessages(prev => [...prev, { sender: 'System', text: "Error processing answer." }]);
            setStatusText('Error');
        } finally {
            setLoading(false);
        }
    };

    // Silent skip: saves a 0-score answer to backend in background, shows a brief system note,
    // then fetches the next question directly WITHOUT waiting for AI evaluation.
    const handleSkipQuestion = async () => {
        if (!id || loading) return;
        isSkippingRef.current = true;
        stopRecording();
        setLoading(true);
        setStatusText('Fetching next question...');

        const responseTime = Date.now() - questionStartTime;
        const skippedQuestion = currentQuestion;
        const skippedDifficulty = currentDifficulty;

        setMessages(prev => [...prev, { sender: 'System', text: '⏭️ Question skipped — difficulty will decrease for the next question.' }]);

        // Fire backend save in background (no await — don't block on Ollama evaluation)
        axios.post(`${API_URL}/interviews/${id}/answer`, {
            question: skippedQuestion,
            answer: "SKIPPED",
            responseTime: responseTime,
            difficulty: skippedDifficulty
        }).catch(() => { /* Non-critical */ });

        // Check if interview should end before getting next question
        if (questionCount >= totalQuestions) {
            setStatusText('Interview Complete!');
            setMessages(prev => [...prev, {
                sender: 'System',
                text: `🎉 Congratulations! You've completed the interview. Thank you for your time!`
            }]);

            try {
                await axios.post(`${API_URL}/interviews/${id}/end`, {
                    status: 'COMPLETED',
                    violationCount: violationCount
                });
            } catch (error) {
                console.error('Error ending interview:', error);
            }

            setTimeout(() => {
                navigate('/history');
            }, 3000);
            return;
        }

        // Instant fallback questions to use if pre-fetch isn't ready (avoids Ollama wait)
        const fallbackQuestions = [
            "Can you walk me through how you approach debugging a challenging bug in your code?",
            "Tell me about a time you had to learn a new technology quickly. How did you handle it?",
            "What software development methodologies have you worked with? Which do you prefer and why?",
            "Describe a project you're proud of. What was your specific contribution?",
            "How do you ensure the quality of your code before submitting it for review?",
            "What is the difference between synchronous and asynchronous programming?",
            "Can you explain what RESTful APIs are and how you've used them?",
            "How do you handle working under tight deadlines or in high-pressure situations?",
        ];

        try {
            let nextQ = "";
            let nextDifficulty = currentDifficulty;

            let currentQueue = questionsQueue;
            if (!currentQueue || currentQueue.length <= questionCount) {
                try {
                    const historyRes = await axios.get(`${API_URL}/interviews/history/${id}`);
                    const updatedGenerated = historyRes.data.preGeneratedQuestions;
                    if (updatedGenerated && updatedGenerated.length > questionCount) {
                        currentQueue = updatedGenerated;
                        setQuestionsQueue(updatedGenerated);
                    }
                } catch (e) {
                    console.error("Failed to load background questions", e);
                }
            }

            // Use pre-fetched question if available, otherwise pick a random fallback instantly
            if (currentQueue && currentQueue.length > questionCount) {
                nextQ = currentQueue[questionCount];
            }

            if (!nextQ) {
                // Pick a random fallback — instant, no network call
                const unusedFallbacks = fallbackQuestions.filter(q =>
                    !Array.from(document.querySelectorAll('*')).some(el => el.textContent?.includes(q.substring(0, 20)))
                );
                nextQ = unusedFallbacks[Math.floor(Math.random() * unusedFallbacks.length)] || fallbackQuestions[0];
                nextDifficulty = 'Easy';
            }

            setCurrentQuestion(nextQ);
            setCurrentDifficulty(nextDifficulty);
            setQuestionStartTime(Date.now());
            setQuestionCount(prev => prev + 1);
            setQuestionTime(0);
            setMessages(prev => [...prev, { sender: 'AI', text: nextQ }]);
        } catch (_e) {
            setMessages(prev => [...prev, { sender: 'System', text: 'Error fetching next question.' }]);
        } finally {
            setLoading(false);
            setStatusText('Ready');
            // Do NOT reset isSkippingRef here, because mediaRecorder.onstop fires asynchronously later 
            // and uses this flag to decide whether to transcribe. mediaRecorder.onstop will reset it itself.
        }
    };

    const handleSendCode = () => {
        const codeMessage = `Here is my code solution (${language}):\n\n${code}`;
        handleSendAnswer(codeMessage);
    };

    const handleRunCode = async () => {
        setIsExecuting(true);
        setOutput('Running...');
        setIsConsoleOpen(true);

        try {
            if (language === 'javascript') {
                // Client-side execution for JS
                const result = executeCode(code, 'javascript');
                setOutput(result.output);
            } else {
                // Server-side execution for others
                const response = await axios.post(`${API_URL}/interviews/${id}/execute`, {
                    language: language,
                    code: code
                });
                setOutput(response.data.output);
            }
        } catch (e: any) {
            const errorMsg = e.response?.data || e.message || 'Execution failed';
            setOutput(`Error: ${errorMsg}`);
        } finally {
            setIsExecuting(false);
        }
    };

    const handleTranscribe = async (audioBlob: Blob) => {
        if (!id) return;
        setLoading(true);
        setStatusText('Processing...');

        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, 'answer.wav');

            const res = await axios.post(`${API_URL}/interviews/${id}/transcribe`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const transcript = res.data.transcript;

            if (!transcript || transcript.trim().length === 0) {
                setMessages(prev => [...prev, { sender: 'System', text: "No speech recognized." }]);
                setLoading(false);
                setStatusText('Ready');
                return;
            }

            // Filter hallucinations
            if (transcript.includes("Thank you for watching") ||
                transcript.includes("Subtitle by") ||
                transcript.length < 2) {
                setStatusText('Ready');
                setLoading(false);
                return;
            }

            setUserAnswer(transcript);

            // AUTO-SEND ENABLED
            handleSendAnswer(transcript);

        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { sender: 'System', text: "Transcription failed." }]);
            setLoading(false);
            setStatusText('Error');
        }
    };

    const analyzeAudio = () => {
        if (!analyserRef.current) return;

        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
            sum += dataArray[i];
        }
        const average = sum / bufferLength;
        const vol = average / 255;

        if (vol > 0.1 && !isSpeaking && !isRecording) {
            setIsNoiseWarning(true);
        } else {
            setIsNoiseWarning(false);
        }

        const now = Date.now();

        // TIMEOUT LOGIC
        // 1. Initial Silence Timeout (30s)
        if (!hasSpokenRef.current && (now - speechStartTimeRef.current > 30000)) {
            stopRecording();
            setStatusText('Skipping due to silence...');
            handleSendAnswer("Skip"); // Auto-skip
            return;
        }

        // 2. Max Answer Duration (60s)
        if (now - speechStartTimeRef.current > 60000) {
            stopRecording();
            setStatusText('Time limit reached. Submitting...');
            // Submitting what we have? 
            // Since we only get transcript AT THE END of recording, we might lose data if we just stop?
            // Actually stopRecording() triggers the onstop event which processes the audio chunks collected SO FAR.
            // So this should work!
            return;
        }

        if (vol > VOICE_VOLUME_THRESHOLD) {
            if (!hasSpokenRef.current) {
                hasSpokenRef.current = true;
                setStatusText('Listening...');
            }
            lastSpeechTimeRef.current = now;
        } else {
            if (hasSpokenRef.current) {
                const silenceDuration = now - lastSpeechTimeRef.current;

                if (silenceDuration > SILENCE_THRESHOLD_MS) {
                    stopRecording(); // This will trigger auto-submission via handleTranscribe -> handleSendAnswer
                } else if (silenceDuration > 1000) {
                    setStatusText(`Silence detected (${Math.ceil((SILENCE_THRESHOLD_MS - silenceDuration) / 1000)}s)...`);
                }
            }
        }
    };

    const startRecording = async () => {
        if (isRecording || isSpeaking) return;

        cancelSpeech();
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) audioChunksRef.current.push(event.data);
            };

            mediaRecorder.onstop = async () => {
                if (recognitionRef.current) {
                    try { recognitionRef.current.stop(); } catch (e) { /* ignore */ }
                }

                // If we're skipping or manually submitting, don't run transcription
                if (isSkippingRef.current || isManualSubmitRef.current) {
                    isSkippingRef.current = false;
                    isManualSubmitRef.current = false;
                    stream.getTracks().forEach(track => track.stop());
                    if (audioContextRef.current?.state !== 'closed') audioContextRef.current?.close();
                    if (vadIntervalRef.current) clearInterval(vadIntervalRef.current);
                    return;
                }

                if (hasSpokenRef.current) {
                    const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
                    await handleTranscribe(audioBlob);
                } else {
                    setStatusText('Ready');
                }

                stream.getTracks().forEach(track => track.stop());
                if (audioContextRef.current?.state !== 'closed') audioContextRef.current?.close();
                if (vadIntervalRef.current) clearInterval(vadIntervalRef.current);
            };

            mediaRecorder.start();
            setIsRecording(true);
            setStatusText('Listening...');

            const audioContext = new AudioContext();
            audioContextRef.current = audioContext;
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 512;
            analyserRef.current = analyser;
            const source = audioContext.createMediaStreamSource(stream);
            sourceRef.current = source;
            source.connect(analyser);

            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            if (SpeechRecognition) {
                const recognition = new SpeechRecognition();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.lang = 'en-US';
                recognition.onresult = (event: any) => {
                    let finalTranscript = '';
                    let interimTranscript = '';
                    for (let i = 0; i < event.results.length; ++i) {
                        if (event.results[i].isFinal) {
                            finalTranscript += event.results[i][0].transcript + ' ';
                        } else {
                            interimTranscript += event.results[i][0].transcript;
                        }
                    }
                    setUserAnswer((finalTranscript + interimTranscript).trim());
                };
                recognition.start();
                recognitionRef.current = recognition;
            }

            hasSpokenRef.current = false;
            speechStartTimeRef.current = Date.now();
            lastSpeechTimeRef.current = Date.now();

            vadIntervalRef.current = setInterval(() => {
                analyzeAudio();
            }, 100);

        } catch (err) {
            console.error("Mic Error:", err);
            setStatusText('Mic Error');
        }
    };

    // --- Effects ---

    // TTS Trigger Effect
    const lastSpokenTextRef = useRef<string>('');

    useEffect(() => {
        scrollToBottom();
        const lastMsg = messages[messages.length - 1];

        // Only speak if:
        // 1. There is a message
        // 2. It's from AI
        // 3. It's NOT the initial "Connecting" message (check index > 0)
        // 4. We haven't spoken this exact text recently (prevent loops)
        if (lastMsg && lastMsg.sender === 'AI' && messages.length > 1) {
            if (lastMsg.text !== lastSpokenTextRef.current) {
                console.log("Triggering TTS for:", lastMsg.text);
                setStatusText('AI Speaking...');
                speak(lastMsg.text);
                lastSpokenTextRef.current = lastMsg.text;
            }
        }
    }, [messages, speak]);

    useEffect(() => {
        // Only auto-start recording if NOT in code mode (maybe?)
        // Or user can speak while coding? Let's allow it but maybe less aggressive.
        // For now, keep it same.
        if (!isSpeaking && !loading && currentQuestion && messages.length > 0) {
            const lastMsg = messages[messages.length - 1];
            if (lastMsg.sender === 'AI') {
                const timeout = setTimeout(() => startRecording(), 500);
                return () => clearTimeout(timeout);
            }
        }
    }, [isSpeaking, loading, currentQuestion, messages]);

    useEffect(() => {
        return () => {
            cancelSpeech();
            stopRecording();
        };
    }, [cancelSpeech, stopRecording]);


    // Initial Load
    const hasStartedRef = useRef(false);

    useEffect(() => {
        if (!isInterviewStarted) return; // Wait for manual start

        const startInterview = async () => {
            if (!id || hasStartedRef.current) return;
            hasStartedRef.current = true;

            // Wait a bit for components to mount
            await new Promise(r => setTimeout(r, 1000));

            try {
                // 1. Fetch History first to restore state
                let fetchedPreGeneratedQuestions: string[] = [];
                let answeredCount = 0;
                try {
                    const historyRes = await axios.get(`${API_URL}/interviews/history/${id}`);
                    const historyData = historyRes.data.questions.map((q: any) => ({
                        question: q.questionText,
                        answer: q.userAnswer || '',
                        score: q.score || 0,
                        timestamp: q.timestamp ? new Date(q.timestamp).toLocaleTimeString() : '',
                        feedback: q.aiFeedback,
                        difficulty: q.difficulty || 'Medium',
                        responseTimeSeconds: q.responseTime ? Math.round(q.responseTime / 1000) : 0
                    }));

                    if (historyRes.data.preGeneratedQuestions && historyRes.data.preGeneratedQuestions.length > 0) {
                        fetchedPreGeneratedQuestions = historyRes.data.preGeneratedQuestions;
                    }

                    // Filter out unanswered questions if any
                    const validHistory = historyData.filter((h: any) => h.answer);
                    answeredCount = validHistory.length;

                    setHistory(validHistory.reverse()); // Newest first for UI

                    if (validHistory.length > 0) {
                        setQuestionCount(validHistory.length + 1);
                        setScore(validHistory[0]?.score || null);
                    }
                } catch (e) {
                    console.log("No history found, starting fresh.");
                }

                // 2. Get Current Question
                let question = '';
                let difficulty = 'Medium';
                let initialQuestions: string[] = fetchedPreGeneratedQuestions;

                if (location.state?.firstQuestion) {
                    console.log("Using pre-generated question from state");
                    question = location.state.firstQuestion;
                    difficulty = location.state.difficulty || 'Medium';
                    initialQuestions = location.state.questions || [];
                    setQuestionsQueue(initialQuestions);

                    // Clear state to prevent reuse on refresh (optional but good practice)
                    window.history.replaceState({}, document.title);
                } else if (initialQuestions.length > 0 && answeredCount < initialQuestions.length) {
                    console.log("Restoring question from DB pre-generated list");
                    question = initialQuestions[answeredCount];
                    difficulty = 'Medium';
                    setQuestionsQueue(initialQuestions);
                } else {
                    console.log("Fetching question from API");
                    try {
                        const res = await axios.post(`${API_URL}/interviews/${id}/question`);
                        question = res.data.question;
                        difficulty = res.data.difficulty || 'Medium';
                    } catch (e) {
                        console.error("AI connection failed. Using fallback.", e);
                        question = "Could you tell me a little bit about your background and experience?";
                        difficulty = "Easy";
                    }
                }

                setCurrentQuestion(question);
                setCurrentDifficulty(difficulty);
                setQuestionStartTime(Date.now());

                setMessages(prev => [
                    ...prev,
                    { sender: 'AI', text: question }
                ]);

            } catch (error) {
                setMessages(prev => [...prev, { sender: 'System', text: "Critical Error: Could not initialize session." }]);
                setStatusText('Error');
                hasStartedRef.current = false;
            }
        };
        startInterview();
    }, [id, isInterviewStarted]);

    useEffect(() => {
        setTTSVolume(volume);
    }, [volume, setTTSVolume]);

    // Heartbeat Effect
    useEffect(() => {
        const checkHeartbeat = async () => {
            try {
                await axios.get('http://localhost:8080/api/interviews/heartbeat');
                setConnectionStatus(prev => ({ ...prev, backend: true }));
            } catch (e) {
                setConnectionStatus(prev => ({ ...prev, backend: false }));
            }

            // AI Service Status (Check separate endpoint if available, for now assume linked)
            try {
                await fetch('http://localhost:5000/health');
                setConnectionStatus(prev => ({ ...prev, ai: true }));
            } catch (e) {
                setConnectionStatus(prev => ({ ...prev, ai: false }));
            }
        };

        checkHeartbeat(); // Initial check
        const interval = setInterval(checkHeartbeat, 10000); // Check every 10s
        return () => clearInterval(interval);
    }, []);

    // Proctoring Logic
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                // Disabled for presentation stability
                // handleViolation("Tab switching is not allowed during the interview.");
                console.warn("Tab switched.");
            }
        };

        const handleFullScreenChange = () => {
            if (!document.fullscreenElement) {
                setIsFullScreen(false);
                handleViolation("Please stay in full-screen mode during the interview.");
            } else {
                setIsFullScreen(true);
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        document.addEventListener("fullscreenchange", handleFullScreenChange);

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            document.removeEventListener("fullscreenchange", handleFullScreenChange);
        };
    }, [violationCount]);

    const enterFullScreen = () => {
        document.documentElement.requestFullscreen().catch(e => {
            console.error("Full screen denied", e);
        });
    };

    // Prevent Copy/Paste
    const handleCopyPaste = (e: any) => {
        e.preventDefault();
        handleViolation("Copy/Paste is strictly prohibited.");
    };

    // Timers
    useEffect(() => {
        if (!isInterviewStarted) return;
        const timer = setInterval(() => {
            setSessionTime(prev => prev + 1);
            setQuestionTime(prev => prev + 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [isInterviewStarted]);

    // Format time Helper
    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleEndSession = async (status: 'COMPLETED' | 'TERMINATED') => {
        try {
            await axios.post(`${API_URL}/interviews/${id}/end`, {
                status: status,
                violationCount: violationCount
            });
            navigate('/dashboard');
        } catch (e) {
            console.error("Failed to end session", e);
            navigate('/dashboard');
        }
    };

    // Use Memo for Avatar to prevent re-renders on every keystroke
    const avatarComponent = useMemo(() => (
        <Avatar />
    ), []);

    // UI RENDER
    return (
        <div className="h-[calc(100vh-8rem)] pt-6 flex flex-col gap-6 font-sans max-w-[1600px] mx-auto w-full px-4 overflow-hidden relative">
            {!isInterviewStarted && (
                <div className="absolute inset-x-4 inset-y-6 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center rounded-2xl">
                    <div className="bg-white p-10 rounded-3xl shadow-2xl max-w-lg w-full text-center flex flex-col items-center">
                        <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-6">
                            <Video size={40} />
                        </div>
                        <h3 className="text-3xl font-black text-slate-800 tracking-tight mb-3">Ready to Begin?</h3>
                        <p className="text-slate-500 mb-8 leading-relaxed font-medium">To ensure a fair proctoring environment, the interview will run in full-screen mode. Please adjust your camera and sit in a well-lit space.</p>

                        <button
                            onClick={() => {
                                unlockAudio();
                                setIsInterviewStarted(true);
                                enterFullScreen();
                                interviewStartTimeRef.current = Date.now();
                            }}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] transition-all text-white font-bold py-4 rounded-xl shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 text-lg"
                        >
                            <Play fill="currentColor" size={20} /> Start Interview
                        </button>
                    </div>
                </div>
            )}

            {/* Header: Clean & Professional with Glassmorphism */}
            <div className={`flex justify-between items-center bg-white/80 backdrop-blur-xl border border-white/50 rounded-xl px-6 py-3 shadow-xl shrink-0 relative overflow-hidden transition-all duration-700 ${!isInterviewStarted ? 'blur-sm opacity-50 pointer-events-none' : ''}`}>
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-50/50 via-transparent to-emerald-50/50 pointer-events-none" />
                <div className="flex items-center gap-6">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            Interview Session
                        </h2>
                        <div className="flex items-center gap-3 mt-1">
                            <p className="text-xs text-slate-500 uppercase tracking-widest">
                                ID #{id}
                            </p>
                            {/* Connection Status */}
                            <div className="flex items-center gap-2 text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                                <div className="flex items-center gap-1">
                                    <div className={`w-1.5 h-1.5 rounded-full ${connectionStatus.backend ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                    <span className={connectionStatus.backend ? 'text-emerald-700' : 'text-rose-700'}>BE</span>
                                </div>
                                <div className="w-px h-3 bg-slate-300" />
                                <div className="flex items-center gap-1">
                                    <div className={`w-1.5 h-1.5 rounded-full ${connectionStatus.ai ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                    <span className={connectionStatus.ai ? 'text-emerald-700' : 'text-rose-700'}>AI</span>
                                </div>
                            </div>
                            {/* Difficulty Indicator */}
                            {currentQuestion && (
                                <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${currentDifficulty === 'Easy' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                                    currentDifficulty === 'Hard' ? 'bg-rose-50 border-rose-200 text-rose-700' :
                                        'bg-amber-50 border-amber-200 text-amber-700'
                                    }`}>
                                    <span>
                                        {currentDifficulty === 'Easy' ? '⭐' :
                                            currentDifficulty === 'Hard' ? '⭐⭐⭐' : '⭐⭐'}
                                    </span>
                                    <span className="uppercase tracking-wider">{currentDifficulty}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Progress & Time */}
                    <div className="hidden md:flex items-center gap-6">
                        {/* Progress Bar */}
                        <div className="flex flex-col gap-1 w-48">
                            <div className="flex justify-between text-xs font-bold text-slate-500">
                                <span>Question {questionCount}/{totalQuestions}</span>
                                <span>{Math.round((questionCount / totalQuestions) * 100)}%</span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-indigo-500 transition-all duration-500"
                                    style={{ width: `${(questionCount / totalQuestions) * 100}%` }}
                                />
                            </div>
                        </div>

                        <div className="h-8 w-px bg-slate-200" />

                        {/* Timers */}
                        <div className="flex gap-4">
                            <div className="flex items-center gap-2 text-slate-600">
                                <Clock size={16} className="text-indigo-500" />
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 leading-none">Session</span>
                                    <span className="text-sm font-mono font-bold leading-none">{formatTime(sessionTime)}</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 text-slate-600">
                                <Clock size={16} className="text-emerald-500" />
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-bold uppercase text-slate-400 leading-none">Question</span>
                                    <span className="text-sm font-mono font-bold leading-none">{formatTime(questionTime)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    {/* Volume Control */}
                    <div className="hidden lg:flex items-center gap-2 group bg-slate-50 hover:bg-white border border-transparent hover:border-slate-200 p-1.5 rounded-lg transition-all">
                        <button onClick={() => setVolume(v => v === 0 ? 1 : 0)} className="text-slate-400 hover:text-indigo-600">
                            {volume === 0 ? <VolumeX size={16} /> : volume < 0.5 ? <Volume1 size={16} /> : <Volume2 size={16} />}
                        </button>
                        <div className="w-0 group-hover:w-20 overflow-hidden transition-all duration-300">
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={volume}
                                onChange={(e) => setVolume(parseFloat(e.target.value))}
                                className="w-20 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                        </div>
                    </div>

                    {/* Mode Toggle */}
                    <div className="bg-slate-100 p-1 rounded-lg flex items-center">
                        <button
                            onClick={() => setIsCodeMode(false)}
                            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${!isCodeMode ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <LayoutIcon size={14} /> Conversation
                        </button>
                        <button
                            onClick={() => setIsCodeMode(true)}
                            className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${isCodeMode ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <Code size={14} /> Code Editor
                        </button>
                    </div>

                    <div className="text-right flex items-center gap-2">
                        {/* Replay Button */}
                        <button
                            onClick={() => {
                                const lastMsg = messages[messages.length - 1];
                                if (lastMsg && lastMsg.sender === 'AI') {
                                    speak(lastMsg.text);
                                }
                            }}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-all"
                            title="Replay Last Message"
                        >
                            <Volume2 size={16} />
                        </button>

                        <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
                            {loading ? <Loader2 className="animate-spin text-indigo-600" size={16} /> :
                                isRecording ? <span className="relative flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                                </span> :
                                    isSpeaking ? <Volume2 className="text-indigo-500" size={16} /> :
                                        <div className="w-3 h-3 rounded-full bg-slate-300" />}
                            <span className={`text-xs font-bold uppercase tracking-wide ${isRecording ? 'text-rose-600' : 'text-slate-600'}`}>
                                {statusText}
                            </span>
                        </div>
                    </div>

                    {/* History disabled during interview to keep scores hidden until the end */}

                    {/* Controls */}
                    <div className="flex gap-2">
                        <Button variant="danger" size="sm" onClick={() => handleEndSession('COMPLETED')}>
                            <PhoneOff size={16} className="mr-2" /> End
                        </Button>
                    </div>
                </div>
            </div>

            {/* Warning Modal */}
            {showWarningModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 text-center shadow-2xl animate-in zoom-in-95 duration-200 border-2 border-rose-500">
                        <div className="mx-auto w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mb-4 text-rose-600">
                            <ShieldAlert size={32} />
                        </div>

                        {violationCount >= 3 ? (
                            <>
                                <h3 className="text-2xl font-bold text-slate-900 mb-2">Interview Terminated</h3>
                                <p className="text-slate-600 mb-6">
                                    You have exceeded the maximum number of malpractice violations.
                                    Your session has been flagged and terminated.
                                </p>
                                <Button variant="danger" onClick={() => handleEndSession('TERMINATED')} className="w-full">
                                    Return to Dashboard
                                </Button>
                            </>
                        ) : (
                            <>
                                <h3 className="text-xl font-bold text-slate-900 mb-2">Proctoring Warning {violationCount}/3</h3>
                                <p className="text-rose-600 font-medium mb-2">{warningMessage}</p>
                                <p className="text-slate-500 text-sm mb-6">
                                    Please stay in full-screen and do not switch tabs.
                                    Further violations will result in disqualification.
                                </p>
                                <Button
                                    variant="primary"
                                    onClick={() => {
                                        setShowWarningModal(false);
                                        if (!document.fullscreenElement) enterFullScreen();
                                    }}
                                    className="w-full"
                                >
                                    I Understand & Enter Full Screen
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* AnswerHistory modal removed from UI to hide results until completion */}

            {/* Main Split View */}
            <div className={`grid gap-6 flex-1 min-h-0 transition-all duration-500 ${isCodeMode ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1 lg:grid-cols-2'}`}>

                {/* Left Side: Avatar + Chat */}
                <div className={`flex flex-col gap-4 h-full min-h-0 ${isCodeMode ? 'lg:col-span-4' : ''}`}>

                    {/* Avatar Area with Premium Glow */}
                    <div className={`relative rounded-2xl overflow-hidden bg-slate-900/95 backdrop-blur-3xl shadow-2xl ring-1 ring-indigo-500/20 flex flex-col items-center justify-center transition-all shrink-0 ${isCodeMode ? 'h-48' : 'h-[45%]'}`}>
                        <div className="absolute inset-0 bg-gradient-to-t from-indigo-500/10 to-transparent pointer-events-none" />
                        {!isCodeMode && (
                            <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
                                <span className="bg-white/10 backdrop-blur-md text-white/90 text-[10px] font-bold px-3 py-1 rounded-full border border-white/10 tracking-wider">
                                    AI INTERVIEWER
                                </span>
                                {isFullScreen && (
                                    <span className="bg-emerald-500/20 backdrop-blur-md text-emerald-400 text-[10px] font-bold px-3 py-1 rounded-full border border-emerald-500/20 tracking-wider flex items-center gap-1">
                                        <ShieldAlert size={12} /> PROCTORING ACTIVE
                                    </span>
                                )}
                            </div>
                        )}

                        {/* Background Noise Warning */}
                        {isNoiseWarning && (
                            <div className="absolute top-4 right-4 z-10 animate-pulse">
                                <span className="bg-rose-500/90 text-white text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-lg shadow-rose-500/20">
                                    <AlertTriangle size={12} /> High Noise Level
                                </span>
                            </div>
                        )}

                        <div className="w-full h-full">
                            {avatarComponent}
                        </div>

                        {/* Audio Waveform & Speaking Indicator Overlay */}
                        <div className="absolute bottom-0 w-full bg-gradient-to-t from-slate-900/90 via-slate-900/50 to-transparent p-4 flex flex-col items-center gap-2">
                            {/* Audio Waveform Visualization */}
                            <div className="h-16 w-full max-w-[300px] opacity-80">
                                <AudioWaveform
                                    analyser={analyserRef.current}
                                    isActive={true}
                                />
                            </div>

                            {isSpeaking && (
                                <div className="flex gap-1 h-1 items-end opacity-50">
                                    <span className="w-1 bg-indigo-400 animate-[bounce_1s_infinite_100ms] h-full"></span>
                                    <span className="w-1 bg-indigo-400 animate-[bounce_1s_infinite_300ms] h-full"></span>
                                    <span className="w-1 bg-indigo-400 animate-[bounce_1s_infinite_150ms] h-full"></span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Chat Transcript with Frosted Glass */}
                    <div className="flex-1 bg-white/80 backdrop-blur-2xl rounded-2xl border border-white/60 shadow-xl flex flex-col min-h-0 overflow-hidden relative">
                        <div className="bg-slate-50/50 px-4 py-3 border-b border-slate-100 flex justify-between items-center backdrop-blur-sm">
                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                <AlertCircle size={14} /> Live Transcript
                            </h3>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {messages.map((m, i) => (
                                <div key={i} className={`flex ${m.sender === 'You' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${m.sender === 'You'
                                        ? 'bg-indigo-600 text-white rounded-br-sm'
                                        : m.sender === 'System'
                                            ? 'bg-amber-50 text-amber-800 text-center w-full text-xs py-1 border border-amber-100'
                                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                                        }`}>
                                        {m.text}
                                    </div>
                                </div>
                            ))}

                            {/* Thinking Indicator */}
                            {loading && (
                                <div className="flex justify-start w-full opacity-80 animate-pulse">
                                    <div className="bg-white/60 border border-white/40 rounded-2xl rounded-bl-sm p-4 shadow-sm w-[85%] flex flex-col gap-3 backdrop-blur-sm">
                                        <div className="h-3 bg-slate-200 rounded-full w-3/4"></div>
                                        <div className="h-3 bg-slate-200 rounded-full w-full"></div>
                                        <div className="h-3 bg-slate-200 rounded-full w-5/6"></div>
                                    </div>
                                </div>
                            )}

                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-4 bg-white/40 backdrop-blur-3xl border-t border-white/60 relative z-10">
                            <div className="absolute inset-0 bg-gradient-to-t from-white/30 to-transparent pointer-events-none" />
                            <div className={`flex items-center gap-3 px-4 py-2.5 border rounded-full transition-all duration-300 ${isRecording ? 'border-rose-400 ring-4 ring-rose-50' : 'border-slate-200 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-50'}`}>
                                {isRecording ? (
                                    <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse shadow-rose-500/50 shadow-lg" />
                                ) : (
                                    <Mic size={16} className="text-slate-400" />
                                )}
                                <input
                                    type="text"
                                    value={userAnswer}
                                    onChange={e => setUserAnswer(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleSendAnswer()}
                                    placeholder={isRecording ? "Listening to your answer..." : "Type your answer here..."}
                                    className="flex-1 bg-transparent focus:outline-none text-slate-700 placeholder:text-slate-400 text-sm font-medium"
                                    disabled={loading}
                                />
                                <button
                                    onClick={handleSkipQuestion}
                                    disabled={loading}
                                    className="px-4 py-2 bg-slate-100 text-slate-600 border border-slate-200 rounded-full hover:bg-slate-200 hover:text-slate-800 disabled:opacity-50 transition-all active:scale-95 text-xs font-bold whitespace-nowrap tracking-wide"
                                >
                                    Skip
                                </button>
                                <button
                                    onClick={() => handleSendAnswer()}
                                    disabled={!userAnswer.trim() || loading}
                                    className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-all hover:scale-105 active:scale-95 shadow-md shadow-indigo-200"
                                >
                                    <Send size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Side: Webcam OR Code Editor */}
                <div className={`flex flex-col gap-4 h-full min-h-0 ${isCodeMode ? 'lg:col-span-8' : ''}`}>

                    {/* Code Editor (Only visible in Code Mode) */}
                    {isCodeMode ? (
                        <div
                            className="flex-1 bg-[#1e1e1e] rounded-2xl overflow-hidden shadow-2xl flex flex-col animate-in fade-in slide-in-from-right-4 duration-500 border border-slate-800 ring-1 ring-white/10"
                            onCopy={handleCopyPaste}
                            onPaste={handleCopyPaste}
                            onCut={handleCopyPaste}
                        >
                            {/* Editor Header */}
                            <div className="bg-[#252526] px-4 py-2 border-b border-slate-700 flex justify-between items-center shrink-0">
                                <div className="flex items-center gap-2">
                                    <Code className="text-blue-400" size={16} />
                                    {/* Language Selector */}
                                    <div className="relative group">
                                        <select
                                            value={language}
                                            onChange={(e) => {
                                                setLanguage(e.target.value);
                                                setCode(getDefaultCode(e.target.value));
                                            }}
                                            className="bg-transparent text-slate-300 font-mono text-xs font-bold focus:outline-none appearance-none pr-4 cursor-pointer hover:text-white"
                                        >
                                            {LANGUAGES.map(lang => (
                                                <option key={lang.id} value={lang.id} className="bg-[#252526] text-slate-300">
                                                    {lang.name}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown size={12} className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Button size="sm" onClick={handleRunCode} disabled={isExecuting} className="bg-emerald-600 hover:bg-emerald-500 text-white border-none py-1 h-8 text-xs font-bold">
                                        {isExecuting ? <Loader2 size={12} className="animate-spin mr-1.5" /> : <Play size={12} className="mr-1.5" />}
                                        RUN
                                    </Button>
                                    <Button size="sm" onClick={handleSendCode} disabled={loading} className="bg-indigo-600 hover:bg-indigo-500 text-white border-none py-1 h-8 text-xs font-bold">
                                        <Send size={12} className="mr-1.5" /> SUBMIT
                                    </Button>
                                </div>
                            </div>

                            {/* Editor Area */}
                            <div className="flex-1 overflow-auto relative font-mono text-sm scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
                                <Editor
                                    value={code}
                                    onValueChange={code => setCode(code)}
                                    highlight={code => code}
                                    padding={24}
                                    style={{
                                        fontFamily: '"Fira Code", "Fira Mono", monospace',
                                        fontSize: 14,
                                        backgroundColor: '#1e1e1e',
                                        color: '#d4d4d4',
                                        minHeight: '100%'
                                    }}
                                    className="min-h-full"
                                />
                            </div>

                            {/* Output Console */}
                            <div className={`bg-[#1e1e1e] border-t border-slate-700 transition-all duration-300 flex flex-col ${isConsoleOpen ? 'h-40' : 'h-8'}`}>
                                <div
                                    className="flex items-center justify-between px-4 py-1.5 bg-[#2d2d2d] cursor-pointer hover:bg-[#333]"
                                    onClick={() => setIsConsoleOpen(!isConsoleOpen)}
                                >
                                    <div className="flex items-center gap-2 text-slate-400">
                                        <Terminal size={14} />
                                        <span className="text-xs font-bold uppercase tracking-wider">Console</span>
                                    </div>
                                    {isConsoleOpen ? <ChevronDown size={14} className="text-slate-500" /> : <ChevronDown size={14} className="text-slate-500 rotate-180" />}
                                </div>
                                {isConsoleOpen && (
                                    <div className="flex-1 p-4 font-mono text-xs text-slate-300 overflow-auto whitespace-pre-wrap">
                                        {output || <span className="text-slate-600 italic">No output yet. Click 'RUN' to execute code.</span>}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        /* Standard Right Side: Webcam (In Non-Code Mode) */
                        <div className="h-full bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center p-8 text-slate-400 relative overflow-hidden group">
                            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-50/50 to-transparent pointer-events-none" />

                            {/* Webcam Container */}
                            <div className="w-full aspect-video max-w-2xl bg-black rounded-2xl overflow-hidden relative shadow-2xl ring-4 ring-white/50 transform transition-transform duration-500 hover:scale-[1.01]">
                                {camOn ? (
                                    <>
                                        <video
                                            ref={videoRef}
                                            autoPlay
                                            playsInline
                                            muted
                                            className="w-full h-full object-cover scale-x-[-1]"
                                        />
                                        <canvas ref={canvasRef} className="hidden" />
                                    </>
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-500 gap-4">
                                        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center">
                                            <VideoOff size={32} className="text-slate-600" />
                                        </div>
                                        <p className="text-sm font-medium text-slate-500">Camera is turned off</p>
                                    </div>
                                )}

                                {/* Camera Controls overlay */}
                                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                    <button onClick={toggleCam} className="p-3 bg-white/10 backdrop-blur-md text-white rounded-full hover:bg-white/20 border border-white/10 transition-all hover:scale-110">
                                        {camOn ? <Video size={20} /> : <VideoOff size={20} />}
                                    </button>
                                    <button onClick={isRecording ? stopRecording : startRecording} className={`p-3 rounded-full border border-white/10 transition-all hover:scale-110 ${isRecording ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30' : 'bg-white/10 backdrop-blur-md text-white hover:bg-white/20'}`}>
                                        {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
                                    </button>
                                </div>
                            </div>

                            <div className="mt-8 text-sm font-medium text-slate-400 flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${camOn ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                {camOn ? "Camera Active" : "Camera Inactive"}
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div >
    );
}
