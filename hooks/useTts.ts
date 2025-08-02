import { useState, useEffect, useRef, useCallback } from 'react';
import { ScriptLine } from '../types';

interface TtsOptions {
    onLineChange?: (index: number | null) => void;
}

export const useTts = (script: ScriptLine[], options?: TtsOptions) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    
    const utteranceQueue = useRef<SpeechSynthesisUtterance[]>([]);
    const currentUtteranceIndex = useRef<number>(0);
    const synth = window.speechSynthesis;

    const { onLineChange } = options || {};

    useEffect(() => {
        const loadVoices = () => {
            const availableVoices = synth.getVoices();
            if(availableVoices.length > 0) {
                 setVoices(availableVoices);
            }
        };

        loadVoices();
        synth.addEventListener('voiceschanged', loadVoices);

        return () => {
            synth.removeEventListener('voiceschanged', loadVoices);
            synth.cancel();
        };
    }, [synth]);
    
    const stop = useCallback(() => {
        synth.cancel();
        setIsPlaying(false);
        setIsPaused(false);
        currentUtteranceIndex.current = 0;
        if (onLineChange) onLineChange(null);
    }, [synth, onLineChange]);

    const play = useCallback(() => {
        if (isPlaying || voices.length === 0) return;

        stop(); // Reset before playing
        
        const hostVoice = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en')) || voices.find(v => v.lang.startsWith('en'));
        const guestVoice = voices.find(v => v.name.includes('Microsoft') && v.name !== hostVoice?.name && v.lang.startsWith('en')) || voices.find(v => v.lang.startsWith('en') && v.name !== hostVoice?.name) || hostVoice;
        
        utteranceQueue.current = script.map(line => {
            const utterance = new SpeechSynthesisUtterance(line.dialogue);
            utterance.voice = line.speaker.toLowerCase() === 'host' ? hostVoice : guestVoice;
            utterance.lang = hostVoice?.lang || 'en-US';
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            return utterance;
        });

        const playNext = () => {
            if (currentUtteranceIndex.current >= utteranceQueue.current.length) {
                stop();
                return;
            }
            const utterance = utteranceQueue.current[currentUtteranceIndex.current];
            
            utterance.onstart = () => {
                if (onLineChange) onLineChange(currentUtteranceIndex.current);
            };

            utterance.onend = () => {
                currentUtteranceIndex.current++;
                playNext();
            };

            utterance.onerror = (event) => {
                console.error('SpeechSynthesis Error', event);
                stop();
            };

            synth.speak(utterance);
        };
        
        setIsPlaying(true);
        setIsPaused(false);
        currentUtteranceIndex.current = 0;
        playNext();

    }, [script, voices, isPlaying, stop, onLineChange, synth]);

    const pause = useCallback(() => {
        if (isPlaying && !isPaused) {
            synth.pause();
            setIsPaused(true);
        }
    }, [isPlaying, isPaused, synth]);

    const resume = useCallback(() => {
        if (isPlaying && isPaused) {
            synth.resume();
            setIsPaused(false);
        }
    }, [isPlaying, isPaused, synth]);
    
    useEffect(() => {
        return () => {
            stop(); // Cleanup on unmount
        };
    }, [stop]);

    return {
        isPlaying,
        isPaused,
        play,
        pause,
        resume,
        stop,
    };
};
