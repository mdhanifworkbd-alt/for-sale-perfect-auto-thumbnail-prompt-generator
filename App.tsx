import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { InputForm } from './components/InputForm';
import { PromptCard } from './components/PromptCard';
import { LoadingSpinner } from './components/LoadingSpinner';
import { generateAllPrompts, generateImage, generateClickbaitTwists } from './services/geminiService';
import { GeneratedPrompt } from './types';
import { SparklesIcon } from './components/icons';

const App: React.FC = () => {
  const [topic, setTopic] = useState<string>('');
  const [styleMode, setStyleMode] = useState<string>('Auto (All Styles)');
  const [prompts, setPrompts] = useState<GeneratedPrompt[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = useCallback(async () => {
    if (!topic.trim()) {
      setError('Please enter a video topic.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setPrompts([]);

    try {
      const newPrompts = await generateAllPrompts(topic, styleMode);
      setPrompts(newPrompts);
    } catch (err: any) {
      console.error(err);
      let errorMessage = 'Failed to generate prompts. Please check your API key and try again.';
      const apiErrorMessage = err?.message || '';

      if (apiErrorMessage.includes('quota') || apiErrorMessage.includes('RESOURCE_EXHAUSTED')) {
          errorMessage = "API quota exceeded. Please check your plan and billing details.";
      } else if (apiErrorMessage.includes('API key not valid')) {
          errorMessage = "The provided API key is not valid. Please check and try again.";
      } else if (apiErrorMessage.includes('blocked')) {
          errorMessage = "The prompt was blocked by safety settings. Please try a different topic.";
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [topic, styleMode]);

  const handleGenerateImage = useCallback(async (promptId: string) => {
    const promptToUpdate = prompts.find(p => p.id === promptId);
    if (!promptToUpdate) return;

    setPrompts(prev => prev.map(p =>
      p.id === promptId ? { ...p, isGeneratingImage: true, error: undefined } : p
    ));

    try {
      const imageUrl = await generateImage(promptToUpdate.prompt);
      setPrompts(prev => prev.map(p =>
        p.id === promptId ? { ...p, imageUrl, isGeneratingImage: false } : p
      ));
    } catch (error: any) {
        let errorMessage = "Image generation failed due to an unknown error.";
        const apiErrorMessage = error?.message || '';

        if (apiErrorMessage.includes('API key not valid')) {
            errorMessage = "Invalid API Key. Please check your key and try again.";
        } else if (apiErrorMessage.includes('quota') || apiErrorMessage.includes('RESOURCE_EXHAUSTED')) {
            errorMessage = "Quota exceeded. Please check your billing details and plan.";
        } else if (apiErrorMessage.includes('blocked')) {
            errorMessage = "Prompt was blocked by safety settings. Try a different topic.";
        }
      setPrompts(prev => prev.map(p =>
        p.id === promptId ? { ...p, imageUrl: null, isGeneratingImage: false, error: errorMessage } : p
      ));
    }
  }, [prompts]);

  const handleFetchClickbaitTwists = useCallback(async (promptId: string, currentPrompt: string) => {
    setPrompts(prev => prev.map(p => p.id === promptId ? { ...p, isUpdating: true, clickbaitVariations: undefined } : p));
    try {
      const twists = await generateClickbaitTwists(currentPrompt);
      setPrompts(prev => prev.map(p => p.id === promptId ? { ...p, clickbaitVariations: twists, isUpdating: false } : p));
    } catch (err) {
      console.error('Failed to fetch clickbait twists:', err);
      setPrompts(prev => prev.map(p => p.id === promptId ? { ...p, isUpdating: false } : p));
    }
  }, []);

  const handleApplyClickbaitTwist = useCallback((promptId: string, newPrompt: string) => {
    setPrompts(prev => prev.map(p => {
      if (p.id === promptId) {
        return { ...p, prompt: newPrompt, clickbaitVariations: undefined };
      }
      return p;
    }));
  }, []);

  const handleCancelTwists = useCallback((promptId: string) => {
    setPrompts(prev => prev.map(p => p.id === promptId ? { ...p, clickbaitVariations: undefined } : p));
  }, []);

  return (
    <div className="min-h-screen text-gray-100 font-sans relative z-10">
      <main className="container mx-auto px-4 py-8">
        <Header />
        <InputForm
          topic={topic}
          setTopic={setTopic}
          styleMode={styleMode}
          setStyleMode={setStyleMode}
          onGenerate={handleGenerate}
          isLoading={isLoading}
        />

        {error && (
          <div className="mt-8 max-w-3xl mx-auto text-center bg-red-500/10 backdrop-blur-sm border border-red-500/20 text-red-300 px-4 py-3 rounded-xl">
            <p>{error}</p>
          </div>
        )}

        {isLoading && prompts.length === 0 && (
          <div className="mt-12 flex flex-col items-center justify-center text-center">
            <LoadingSpinner />
            <p className="mt-4 text-lg text-gray-400">Generating brilliant ideas...</p>
            <p className="text-sm text-gray-500">This may take a moment.</p>
          </div>
        )}
        
        {prompts.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 mb-8 flex items-center justify-center gap-3">
              <SparklesIcon /> Generated Thumbnails
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {prompts.map((p) => (
                <PromptCard 
                  key={p.id} 
                  promptData={p}
                  onGenerateImage={handleGenerateImage}
                  onFetchClickbaitTwists={handleFetchClickbaitTwists}
                  onApplyClickbaitTwist={handleApplyClickbaitTwist}
                  onCancelTwists={handleCancelTwists}
                />
              ))}
            </div>
          </div>
        )}
      </main>
      <footer className="text-center py-6 text-gray-500 text-sm">
        <p>Powered by Gemini API</p>
      </footer>
    </div>
  );
};

export default App;