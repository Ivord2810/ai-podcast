import React, { useRef, useState, useCallback } from 'react';
import { PodcastData } from '../types';
import { DownloadIcon, ClipboardIcon, SpeakerWaveIcon } from './icons';
import AudioPlayer from './AudioPlayer';

interface PodcastDisplayProps {
  podcast: PodcastData;
  onReset: () => void;
}

const PodcastDisplay: React.FC<PodcastDisplayProps> = ({ podcast, onReset }) => {
  const scriptRef = useRef<HTMLDivElement>(null);
  const [currentLineIndex, setCurrentLineIndex] = useState<number | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  const getScriptAsText = useCallback(() => {
    return `Title: ${podcast.title}\n\nSummary: ${podcast.summary}\n\nHost Persona: ${podcast.host_persona}\nGuest Persona: ${podcast.guest_persona}\n\n--- SCRIPT ---\n\n` +
     podcast.script.map(line => `${line.speaker}: ${line.dialogue}`).join('\n\n');
  }, [podcast]);

  const copyToClipboard = useCallback(() => {
    const scriptText = getScriptAsText();
    navigator.clipboard.writeText(scriptText).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }, (err) => {
      console.error('Could not copy text: ', err);
      alert('Failed to copy script.');
    });
  }, [getScriptAsText]);

  const downloadScript = useCallback(() => {
    const scriptText = getScriptAsText();
    const blob = new Blob([scriptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${podcast.title.replace(/\s+/g, '_').toLowerCase()}_script.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [podcast.title, getScriptAsText]);
  
  const generatePlayerHtml = (podcastData: PodcastData): string => {
    const podcastJson = JSON.stringify(podcastData, null, 2);
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Audio Player: ${podcast.title}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 2rem; background-color: #111827; color: #f3f4f6; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
        .container { max-width: 800px; width: 100%; background: #1f2937; border-radius: 1rem; padding: 2rem; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05); border: 1px solid #374151;}
        h1 { font-size: 2rem; font-weight: bold; color: #818cf8; margin-top: 0; }
        p { color: #d1d5db; }
        #controls { margin-top: 1.5rem; display: flex; gap: 1rem; }
        button { font-size: 1rem; font-weight: 600; padding: 0.75rem 1.5rem; border-radius: 0.5rem; border: none; cursor: pointer; background-color: #4f46e5; color: white; transition: background-color 0.2s; }
        button:hover { background-color: #6366f1; }
        button:disabled { background-color: #3730a3; cursor: not-allowed; }
        #status { margin-top: 1rem; color: #9ca3af; font-style: italic; }
        #script-display { margin-top: 1.5rem; max-height: 40vh; overflow-y: auto; padding: 1rem; background: #111827; border-radius: 0.5rem; border: 1px solid #374151; }
        .line { padding: 0.5rem; border-radius: 0.25rem; transition: background-color 0.3s; }
        .line.active { background-color: #3730a3; }
        .speaker { font-weight: bold; }
        .host { color: #a5b4fc; }
        .guest { color: #c4b5fd; }
    </style>
</head>
<body>
    <div class="container">
        <h1>${podcast.title}</h1>
        <p>${podcast.summary}</p>
        <div id="controls">
            <button id="play-pause-btn">Play</button>
            <button id="stop-btn">Stop</button>
        </div>
        <p id="status">Ready to play.</p>
        <div id="script-display"></div>
    </div>
    <script>
        const podcastData = ${podcastJson};
        const synth = window.speechSynthesis;
        let utterances = [];
        let hostVoice, guestVoice;
        let currentLineIndex = -1;
        let isPaused = false;

        const playPauseBtn = document.getElementById('play-pause-btn');
        const stopBtn = document.getElementById('stop-btn');
        const statusEl = document.getElementById('status');
        const scriptDisplayEl = document.getElementById('script-display');

        function loadVoices() {
            return new Promise(resolve => {
                let voices = synth.getVoices();
                if (voices.length) {
                    resolve(voices);
                    return;
                }
                synth.onvoiceschanged = () => {
                    voices = synth.getVoices();
                    resolve(voices);
                };
            });
        }

        async function setupPlayback() {
            const voices = await loadVoices();
            hostVoice = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en')) || voices.find(v => v.lang.startsWith('en'));
            guestVoice = voices.find(v => v.name.includes('Microsoft') && v.name !== hostVoice?.name && v.lang.startsWith('en')) || voices.find(v => v.lang.startsWith('en') && v.name !== hostVoice?.name) || hostVoice;
            
            utterances = podcastData.script.map(line => {
                const utterance = new SpeechSynthesisUtterance(line.dialogue);
                utterance.voice = line.speaker.toLowerCase() === 'host' ? hostVoice : guestVoice;
                utterance.lang = hostVoice?.lang || 'en-US';
                return utterance;
            });
            renderScript();
        }

        function renderScript() {
            scriptDisplayEl.innerHTML = podcastData.script.map((line, index) => \`
                <div class="line" id="line-\${index}">
                    <span class="speaker \${line.speaker.toLowerCase()}">\${line.speaker}:</span>
                    <span>\${line.dialogue}</span>
                </div>
            \`).join('');
        }

        function highlightLine(index) {
            document.querySelectorAll('.line').forEach(el => el.classList.remove('active'));
            if (index !== -1) {
                const lineEl = document.getElementById(\`line-\${index}\`);
                if (lineEl) {
                  lineEl.classList.add('active');
                  lineEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            }
        }

        function playNextLine() {
            if (currentLineIndex >= utterances.length -1 || synth.speaking && !isPaused) {
                stopPlayback();
                return;
            }
            currentLineIndex++;
            const utterance = utterances[currentLineIndex];
            utterance.onstart = () => {
                isPaused = false;
                highlightLine(currentLineIndex);
                statusEl.textContent = \`Speaking: \${podcastData.script[currentLineIndex].speaker}\`;
            };
            utterance.onend = () => {
                if (currentLineIndex < utterances.length - 1) {
                    playNextLine();
                } else {
                    stopPlayback();
                }
            };
            synth.speak(utterance);
        }

        function stopPlayback() {
            synth.cancel();
            playPauseBtn.textContent = 'Play';
            currentLineIndex = -1;
            isPaused = false;
            highlightLine(-1);
            statusEl.textContent = 'Playback stopped.';
        }

        playPauseBtn.addEventListener('click', () => {
            if (synth.speaking) {
                if(isPaused) {
                    synth.resume();
                    isPaused = false;
                    playPauseBtn.textContent = 'Pause';
                    statusEl.textContent = \`Speaking: \${podcastData.script[currentLineIndex].speaker}\`;
                } else {
                    synth.pause();
                    isPaused = true;
                    playPauseBtn.textContent = 'Resume';
                    statusEl.textContent = 'Playback paused.';
                }
            } else {
                playPauseBtn.textContent = 'Pause';
                playNextLine();
            }
        });

        stopBtn.addEventListener('click', stopPlayback);

        window.addEventListener('beforeunload', () => synth.cancel());

        setupPlayback();
    </script>
</body>
</html>`;
  };

  const downloadAudioPlayer = () => {
    const htmlContent = generatePlayerHtml(podcast);
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${podcast.title.replace(/\s+/g, '_').toLowerCase()}_audio_player.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-gray-800/50 p-6 sm:p-8 rounded-2xl shadow-lg border border-gray-700 w-full animate-fade-in">
      <header className="border-b border-gray-700 pb-4 mb-6">
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">{podcast.title}</h2>
        <p className="text-gray-400 mt-2">{podcast.summary}</p>
      </header>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-gray-900/70 p-4 rounded-lg border border-gray-700">
          <h3 className="font-semibold text-lg text-indigo-300">Host Persona</h3>
          <p className="text-gray-300 mt-1">{podcast.host_persona}</p>
        </div>
        <div className="bg-gray-900/70 p-4 rounded-lg border border-gray-700">
          <h3 className="font-semibold text-lg text-purple-300">Guest Persona</h3>
          <p className="text-gray-300 mt-1">{podcast.guest_persona}</p>
        </div>
      </div>

      <div className="mb-6 bg-gray-900/70 p-4 rounded-lg border border-gray-700">
          <h3 className="text-xl font-bold text-gray-200 mb-3">Audio Player</h3>
          <AudioPlayer script={podcast.script} onLineChange={setCurrentLineIndex} />
      </div>

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-2xl font-bold text-gray-200">Script</h3>
        <div className="flex items-center gap-2">
            <button onClick={downloadAudioPlayer} className="flex items-center gap-2 p-2 rounded-md bg-gray-700 hover:bg-gray-600 transition-colors" title="Download Audio Player">
                <SpeakerWaveIcon className="w-5 h-5 text-gray-300" />
            </button>
            <button onClick={downloadScript} className="p-2 rounded-md bg-gray-700 hover:bg-gray-600 transition-colors" title="Download Text Script">
                <DownloadIcon className="w-5 h-5 text-gray-300" />
            </button>
            <button onClick={copyToClipboard} className="p-2 rounded-md bg-gray-700 hover:bg-gray-600 transition-colors" title="Copy Script">
                <ClipboardIcon className="w-5 h-5 text-gray-300" />
                 {isCopied && <span className="text-xs text-indigo-300 absolute -bottom-6 right-0">Copied!</span>}
            </button>
        </div>
      </div>
      
      <div ref={scriptRef} className="max-h-[50vh] overflow-y-auto space-y-1 p-4 bg-gray-900 rounded-lg border border-gray-700 custom-scrollbar">
        {podcast.script.map((line, index) => (
          <div key={index} className={`dialogue-line flex items-start gap-4 p-2 rounded-md transition-colors duration-300 ${index === currentLineIndex ? 'bg-indigo-900/50' : ''}`}>
            <span className={`speaker font-bold w-20 shrink-0 ${line.speaker.toLowerCase() === 'host' ? 'text-indigo-300' : 'text-purple-300'}`}>{line.speaker}:</span>
            <p className="dialogue text-gray-300 flex-1">{line.dialogue}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 text-center">
        <button
          onClick={onReset}
          className="bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-500 transition-colors duration-300"
        >
          Generate Another Podcast
        </button>
      </div>
    </div>
  );
};

export default PodcastDisplay;
