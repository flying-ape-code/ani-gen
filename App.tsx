import React, { useState } from 'react';
import StoryInput from './components/StoryInput';
import StoryDashboard from './components/StoryDashboard';
import { Story, AnimeStyle, AspectRatio, GenerationState } from './types';
import * as GeminiService from './services/gemini';

const App: React.FC = () => {
  const [story, setStory] = useState<Story | null>(null);
  const [status, setStatus] = useState<GenerationState>({
    isGeneratingStory: false,
    isGeneratingCover: false,
    generatingSceneIds: [],
    generatingCharacterIndices: []
  });
  const [error, setError] = useState<string | null>(null);

  // Robust error handling for user feedback
  const handleApiError = (err: any, context: string) => {
    console.error(err);
    
    let msg = "Unknown error";
    try {
        if (err) {
             msg = err.message || (typeof err === 'object' ? JSON.stringify(err) : String(err));
        }
        
        // Try to parse JSON error message if it looks like one (e.g. { "error": { "code": 500 ... } })
        if (msg.trim().startsWith('{')) {
            const parsed = JSON.parse(msg);
            if (parsed.error && parsed.error.message) {
                msg = parsed.error.message;
            } else if (parsed.error && parsed.error.code) {
                msg = `Server Error (${parsed.error.code}): ${parsed.error.status || 'Unknown Status'}`;
            }
        }
    } catch (e) {
        // ignore parse error, use original msg
    }

    let userMessage = `Failed to ${context}. `;

    if (msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED")) {
      userMessage = "API Quota Limit Reached. Please wait a while or use a different API Key.";
      // Automatically attempt to open key selector if available
      if ((window as any).aistudio?.openSelectKey) {
         setTimeout(() => (window as any).aistudio.openSelectKey(), 1000);
      }
    } else if (msg.includes("API Key")) {
      userMessage = "API Key error. Please check your key configuration.";
       if ((window as any).aistudio?.openSelectKey) {
         setTimeout(() => (window as any).aistudio.openSelectKey(), 1000);
      }
    } else if (msg.includes("500") || msg.includes("Internal Server Error")) {
      userMessage += "The AI service is currently experiencing high load. Please try again in a few moments.";
    } else if (msg.includes("Incomplete story")) {
       userMessage += "The AI generated an incomplete story structure. Please try again.";
    } else {
      userMessage += msg.length > 150 ? "An unexpected error occurred." : msg;
    }
    
    setError(userMessage);
  };

  const handleGenerateStory = async (prompt: string, style: AnimeStyle, ratio: AspectRatio) => {
    setError(null);
    setStatus(prev => ({ ...prev, isGeneratingStory: true }));
    
    try {
      const generatedData = await GeminiService.generateStory(prompt, style, ratio);
      
      // Safety check: ensure we actually have scenes to display
      if (!generatedData.scenes || generatedData.scenes.length === 0) {
         throw new Error("Generated story contains no scenes.");
      }

      setStory({
        ...generatedData,
        coverUrl: undefined, // ensure no cover initially
        style,
        aspectRatio: ratio
      });
    } catch (err: any) {
      handleApiError(err, "generate story");
      // If we failed to get a good story, stay on input screen
      setStory(null);
    } finally {
      setStatus(prev => ({ ...prev, isGeneratingStory: false }));
    }
  };

  const handleGenerateCover = async () => {
    if (!story) return;
    setError(null);
    setStatus(prev => ({ ...prev, isGeneratingCover: true }));

    try {
      const coverUrl = await GeminiService.generateCoverImage(story);
      setStory(prev => prev ? { ...prev, coverUrl } : null);
    } catch (err: any) {
      handleApiError(err, "generate cover art");
    } finally {
      setStatus(prev => ({ ...prev, isGeneratingCover: false }));
    }
  };

  const handleGenerateSceneVideo = async (sceneId: number) => {
    if (!story) return;
    setError(null);
    setStatus(prev => ({ 
      ...prev, 
      generatingSceneIds: [...prev.generatingSceneIds, sceneId] 
    }));

    try {
      const scene = story.scenes.find(s => s.id === sceneId);
      if (!scene) throw new Error("Scene not found");

      // Generate Video and Audio in parallel
      const videoPromise = GeminiService.generateSceneVideo(story, scene);
      
      // Only generate speech if there is narration
      const audioPromise = scene.narration 
        ? GeminiService.generateSpeech(scene.narration).catch(e => {
            console.warn("Audio generation failed, continuing with video only", e);
            return undefined;
          })
        : Promise.resolve(undefined);

      const [videoUrl, audioUrl] = await Promise.all([videoPromise, audioPromise]);

      setStory(prev => {
        if (!prev) return null;
        return {
          ...prev,
          scenes: prev.scenes.map(s => s.id === sceneId ? { ...s, videoUrl, audioUrl } : s)
        };
      });

    } catch (err: any) {
      handleApiError(err, `generate video for scene ${sceneId}`);
    } finally {
      setStatus(prev => ({ 
        ...prev, 
        generatingSceneIds: prev.generatingSceneIds.filter(id => id !== sceneId) 
      }));
    }
  };

  const handleGenerateCharacterImage = async (index: number) => {
    if (!story) return;
    const character = story.characters[index];
    if (!character) return;

    setError(null);
    setStatus(prev => ({
        ...prev,
        generatingCharacterIndices: [...prev.generatingCharacterIndices, index]
    }));

    try {
        const imageUrl = await GeminiService.generateCharacterImage(character, story.style);
        setStory(prev => {
            if (!prev) return null;
            const newChars = [...prev.characters];
            newChars[index] = { ...newChars[index], imageUrl };
            return { ...prev, characters: newChars };
        });
    } catch (err: any) {
        handleApiError(err, `generate image for ${character.name}`);
    } finally {
        setStatus(prev => ({
            ...prev,
            generatingCharacterIndices: prev.generatingCharacterIndices.filter(i => i !== index)
        }));
    }
  };

  const handleGenerateAllCharacterImages = async () => {
    if (!story) return;
    
    // Find indices of characters that don't have images
    const indicesToGenerate = story.characters
        .map((c, idx) => c.imageUrl ? -1 : idx)
        .filter(idx => idx !== -1);
    
    if (indicesToGenerate.length === 0) return;

    // Trigger them all (Gemini service has retry logic)
    indicesToGenerate.forEach(index => {
        handleGenerateCharacterImage(index);
    });
  };

  const handleCharacterImageUpload = (index: number, imageUrl: string) => {
    setStory(prev => {
        if (!prev) return null;
        const newChars = [...prev.characters];
        newChars[index] = { ...newChars[index], imageUrl };
        return { ...prev, characters: newChars };
    });
  };

  const handleUpdateCharacterTraits = (index: number, newTraits: string) => {
    setStory(prev => {
        if (!prev) return null;
        const newChars = [...prev.characters];
        newChars[index] = { ...newChars[index], visualTraits: newTraits };
        return { ...prev, characters: newChars };
    });
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 selection:bg-indigo-500 selection:text-white">
      {/* Background Ambience */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-900/20 rounded-full blur-[120px]"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        <header className="flex justify-between items-center mb-12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-500/30">
              A
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">AniGen</span>
          </div>
          {(window as any).aistudio && (
             <button 
                onClick={() => (window as any).aistudio?.openSelectKey()} 
                className="text-xs text-slate-400 hover:text-white underline"
             >
                Manage API Key
             </button>
          )}
        </header>

        {error && (
          <div className="max-w-4xl mx-auto mb-6 bg-red-500/10 border border-red-500/50 text-red-200 p-4 rounded-lg flex items-center justify-between gap-3 animate-pulse-once">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              <p className="text-sm font-medium">{error}</p>
            </div>
            {/* Show action button if it's a quota error */}
            {(error.includes("Quota") || error.includes("Key")) && (window as any).aistudio && (
               <button 
                 onClick={() => (window as any).aistudio?.openSelectKey()}
                 className="bg-red-500 hover:bg-red-600 text-white text-xs px-3 py-1.5 rounded-md whitespace-nowrap transition-colors"
               >
                 Switch Key
               </button>
            )}
          </div>
        )}

        {!story ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
             <div className="text-center mb-12 max-w-2xl">
               <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mb-6 leading-tight">
                 Turn Ideas into Anime Stories
               </h1>
               <p className="text-lg text-slate-400">
                 Describe your plot, choose a style, and let AI generate the script, characters, and scenes. Then, bring them to life with video generation.
               </p>
             </div>
            <StoryInput 
              onGenerate={handleGenerateStory} 
              isGenerating={status.isGeneratingStory} 
            />
          </div>
        ) : (
          <StoryDashboard 
            story={story}
            generatingCover={status.isGeneratingCover}
            generatingSceneIds={status.generatingSceneIds}
            generatingCharacterIndices={status.generatingCharacterIndices}
            onGenerateCover={handleGenerateCover}
            onGenerateSceneVideo={handleGenerateSceneVideo}
            onGenerateCharacterImage={handleGenerateCharacterImage}
            onGenerateAllCharacterImages={handleGenerateAllCharacterImages}
            onCharacterImageUpload={handleCharacterImageUpload}
            onUpdateCharacterTraits={handleUpdateCharacterTraits}
            onReset={() => setStory(null)}
          />
        )}
      </div>
    </div>
  );
};

export default App;