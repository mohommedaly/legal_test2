import { useCallback, useEffect, useRef, useState } from 'react';

/** Browser speech recognition. `onText` receives the transcript as it is heard. */
export function useVoice(onText) {
    const [supported, setSupported] = useState(true);
    const [listening, setListening] = useState(false);
    const recognition = useRef(null);
    const handler = useRef(onText);
    handler.current = onText;

    useEffect(() => {
        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Recognition) {
            setSupported(false);
            return undefined;
        }
        const rec = new Recognition();
        rec.continuous = false;
        rec.interimResults = true;
        rec.lang = navigator.language || 'en-IN';
        rec.onstart = () => setListening(true);
        rec.onend = () => setListening(false);
        rec.onerror = (e) => {
            console.warn('Speech recognition event:', e.error);
            setListening(false);
        };
        rec.onresult = (event) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
            handler.current(transcript);
        };
        recognition.current = rec;
        return () => rec.abort();
    }, []);

    const toggle = useCallback(() => {
        const rec = recognition.current;
        if (!rec) {
            window.alert('Voice input is not supported or permitted in this browser.');
            return;
        }
        try {
            if (listening) rec.stop();
            else rec.start();
        } catch (e) {
            console.error('Error starting speech:', e);
            setListening(false);
        }
    }, [listening]);

    return { supported, listening, toggle };
}
