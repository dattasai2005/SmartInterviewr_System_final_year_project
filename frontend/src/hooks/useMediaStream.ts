import { useState, useCallback } from 'react';

export function useMediaStream(initialMic = true, initialCam = true) {
    const [micOn, setMicOn] = useState(initialMic);
    const [camOn, setCamOn] = useState(initialCam);

    const toggleMic = useCallback(() => {
        setMicOn(prev => !prev);
    }, []);

    const toggleCam = useCallback(() => {
        setCamOn(prev => !prev);
    }, []);

    return {
        micOn,
        camOn,
        toggleMic,
        toggleCam,
        setMicOn,
        setCamOn
    };
}
