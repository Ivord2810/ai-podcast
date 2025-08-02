import React from 'react';
import { useTts } from '../hooks/useTts';
import { ScriptLine } from '../types';
import { PlayIcon, PauseIcon, StopIcon } from './icons';

interface AudioPlayerProps {
    script: ScriptLine[];
    onLineChange: (index: number | null) => void;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ script, onLineChange }) => {
    const {
        isPlaying,
        isPaused,
        play,
        pause,
        resume,
        stop,
    } = useTts(script, { onLineChange });

    const handlePlayPause = () => {
        if (isPlaying) {
            if (isPaused) {
                resume();
            } else {
                pause();
            }
        } else {
            play();
        }
    };
    
    const handleStop = () => {
        stop();
    };

    return (
        <div className="flex items-center gap-4">
            <button
                onClick={handlePlayPause}
                className="flex items-center justify-center p-3 bg-indigo-600 rounded-full text-white hover:bg-indigo-500 transition-colors disabled:bg-indigo-800"
                aria-label={isPlaying && !isPaused ? 'Pause' : 'Play'}
                title={isPlaying && !isPaused ? 'Pause' : 'Play'}
            >
                {isPlaying && !isPaused ? (
                    <PauseIcon className="w-6 h-6" />
                ) : (
                    <PlayIcon className="w-6 h-6" />
                )}
            </button>
             <button
                onClick={handleStop}
                disabled={!isPlaying}
                className="flex items-center justify-center p-2 bg-gray-700 rounded-full text-white hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Stop"
                title="Stop"
            >
                <StopIcon className="w-5 h-5" />
            </button>
            <div className="text-gray-400 text-sm">
                {isPlaying ? (isPaused ? 'Paused' : 'Playing...') : 'Ready to play'}
            </div>
        </div>
    );
};

export default AudioPlayer;
