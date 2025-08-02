
import React, { useState, useCallback } from 'react';
import { PodcastData } from './types';
import { generatePodcastScript } from './services/geminiService';
import TopicForm from './components/TopicForm';
import PodcastDisplay from './components/PodcastDisplay';
import Loader from './components/Loader';
import { LogoIcon } from './components/icons';

const App: React.FC = () => {
  const [topic, setTopic] = useState<string>('');
  const [podcast, setPodcast] = useState<PodcastData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = useCallback(async () => {
    if (!topic.trim()) return;

    setIsLoading(true);
    setError(null);
    setPodcast(null);

    try {
      const generatedPodcast = await generatePodcastScript(topic);
      setPodcast(generatedPodcast);
    } catch (err) {
      console.error(err);
      setError('Failed to generate podcast. The topic might be too sensitive or the request timed out. Please try a different topic.');
    } finally {
      setIsLoading(false);
    }
  }, [topic]);

  const handleReset = useCallback(() => {
    setTopic('');
    setPodcast(null);
    setError(null);
    setIsLoading(false);
  }, []);

  const renderContent = () => {
    if (isLoading) {
      return <Loader message="Generating your podcast... This might take a minute." />;
    }
    if (error) {
      return (
        <div className="text-center text-red-400 bg-red-900/50 p-6 rounded-lg">
          <p className="font-semibold">An Error Occurred</p>
          <p className="mt-2">{error}</p>
          <button
            onClick={handleReset}
            className="mt-6 bg-indigo-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-indigo-500 transition-colors duration-300"
          >
            Try Again
          </button>
        </div>
      );
    }
    if (podcast) {
      return <PodcastDisplay podcast={podcast} onReset={handleReset} />;
    }
    return (
      <TopicForm
        topic={topic}
        setTopic={setTopic}
        onSubmit={handleGenerate}
        isLoading={isLoading}
      />
    );
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col items-center p-4 sm:p-6 lg:p-8 font-sans">
      <header className="w-full max-w-4xl text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-2">
            <LogoIcon className="w-10 h-10 text-indigo-400" />
            <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
              AI Podcast Generator
            </h1>
        </div>
        <p className="text-gray-400 mt-2 max-w-2xl mx-auto">
          Turn any topic into a 30-minute, two-person podcast script in seconds.
        </p>
      </header>
      <main className="w-full max-w-4xl flex-grow flex flex-col justify-center">
        {renderContent()}
      </main>
      <footer className="w-full max-w-4xl text-center mt-8 text-gray-500 text-sm">
        <p>Generated content is for creative purposes. Personas and dialogue are fictional.</p>
      </footer>
    </div>
  );
};

export default App;
