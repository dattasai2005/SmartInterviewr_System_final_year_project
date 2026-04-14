import { useState, useCallback, useRef, useEffect } from 'react';

export function useTTS() {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const audioQueueRef = useRef<string[]>([]);
    const currentAudioRef = useRef<HTMLAudioElement | null>(null);
    const isProcessingRef = useRef(false);
    const volumeRef = useRef(1.0);
    const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);

    const AI_SERVICE_URL = 'http://localhost:5000';

    const unlockAudio = useCallback(() => {
        // Play and immediately pause a silent audio snippet to unlock audio context in browsers
        const audio = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA");
        audio.volume = 0;
        audio.play().then(() => {
            audio.pause();
        }).catch(e => console.warn("Audio unlock failed", e));

        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance('');
            utterance.volume = 0;
            window.speechSynthesis.speak(utterance);
        }
    }, []);

    const setVolume = useCallback((vol: number) => {
        volumeRef.current = vol;
        if (currentAudioRef.current) {
            currentAudioRef.current.volume = vol;
        }
    }, []);

    const processQueue = useCallback(async () => {
        if (isProcessingRef.current || audioQueueRef.current.length === 0) {
            return;
        }

        isProcessingRef.current = true;
        setIsSpeaking(true);

        const text = audioQueueRef.current.shift()!;
        console.log('[TTS] Processing text:', text.substring(0, 50) + '...');

        try {
            abortControllerRef.current = new AbortController();

            // Call backend TTS service
            const response = await fetch(`${AI_SERVICE_URL}/speak`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, lang: 'en' }),
                signal: abortControllerRef.current.signal
            });

            if (!response.ok) {
                console.warn('[TTS] Backend TTS failed, falling back to browser TTS:', response.status);
                throw new Error('TTS service failed');
            }

            const audioBlob = await response.blob();
            // ... (rest of audio processing)
            const audioUrl = URL.createObjectURL(audioBlob);
            const audio = new Audio(audioUrl);
            audio.volume = volumeRef.current;
            currentAudioRef.current = audio;

            audio.onended = () => {
                URL.revokeObjectURL(audioUrl);
                currentAudioRef.current = null;
                isProcessingRef.current = false;
                setTimeout(() => {
                    if (audioQueueRef.current.length > 0) processQueue();
                    else setIsSpeaking(false);
                }, 300);
            };

            audio.onerror = (e) => {
                console.error('[TTS] Audio playback error:', e);
                isProcessingRef.current = false;
                setIsSpeaking(false);
            };

            await audio.play();
        } catch (error: any) {
            if (error.name === 'AbortError') {
                return; // Silently exit without processing the next queue if aborted
            }
            console.error('[TTS] Error in processQueue, using fallback:', error);

            // Fallback to Browser Speech Synthesis
            if ('speechSynthesis' in window) {
                const utterance = new SpeechSynthesisUtterance(text);
                utteranceRef.current = utterance; // Keep reference to prevent GC
                utterance.volume = volumeRef.current;
                utterance.rate = 1.0;
                utterance.pitch = 1.0;

                // Try to find a good English voice
                const voices = window.speechSynthesis.getVoices();
                const preferredVoice = voices.find(v => v.name.includes('Google US English')) ||
                    voices.find(v => v.lang.includes('en-US')) ||
                    voices[0];
                if (preferredVoice) utterance.voice = preferredVoice;

                utterance.onend = () => {
                    isProcessingRef.current = false;
                    utteranceRef.current = null;
                    setTimeout(() => {
                        if (audioQueueRef.current.length > 0) processQueue();
                        else setIsSpeaking(false);
                    }, 300);
                };

                utterance.onerror = () => {
                    isProcessingRef.current = false;
                    setIsSpeaking(false);
                    utteranceRef.current = null;
                };

                window.speechSynthesis.speak(utterance);
            } else {
                isProcessingRef.current = false;
                setIsSpeaking(false);
            }
        }
    }, []);

    const speak = useCallback((text: string) => {
        if (!text || text.trim().length === 0) return;

        audioQueueRef.current.push(text);
        processQueue();
    }, [processQueue]);

    const cancel = useCallback(() => {
        audioQueueRef.current = [];
        if (currentAudioRef.current) {
            currentAudioRef.current.pause();
            currentAudioRef.current = null;
        }
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        isProcessingRef.current = false;
        setIsSpeaking(false);
    }, []);

    useEffect(() => {
        return () => {
            cancel();
        };
    }, [cancel]);

    return { speak, isSpeaking, cancel, setVolume, unlockAudio };
}
