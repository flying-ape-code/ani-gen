import React from 'react';
import { Story, Scene } from '../types';
import SceneCard from './SceneCard';
import CharacterCard from './CharacterCard';
import Button from './Button';

interface StoryDashboardProps {
  story: Story;
  generatingCover: boolean;
  generatingSceneIds: number[];
  generatingCharacterIndices: number[];
  onGenerateCover: () => void;
  onGenerateSceneVideo: (sceneId: number) => void;
  onGenerateCharacterImage: (index: number) => void;
  onGenerateAllCharacterImages: () => void;
  onCharacterImageUpload: (index: number, imageUrl: string) => void;
  onUpdateCharacterTraits: (index: number, traits: string) => void;
  onReset: () => void;
}

const StoryDashboard: React.FC<StoryDashboardProps> = ({
  story,
  generatingCover,
  generatingSceneIds,
  generatingCharacterIndices,
  onGenerateCover,
  onGenerateSceneVideo,
  onGenerateCharacterImage,
  onGenerateAllCharacterImages,
  onCharacterImageUpload,
  onUpdateCharacterTraits,
  onReset
}) => {
  const charactersMissingImages = story.characters.some(c => !c.imageUrl);
  const isGeneratingAnyCharacter = generatingCharacterIndices.length > 0;

  return (
    <div className="w-full max-w-6xl mx-auto space-y-12 animate-fade-in">
      
      {/* Header / Cover Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Cover Image */}
        <div className="md:col-span-1">
          <div className={`relative rounded-xl overflow-hidden shadow-2xl border-2 border-slate-700 group ${story.aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-square'}`}>
            {story.coverUrl ? (
              <>
                <img src={story.coverUrl} alt="Cover" className="w-full h-full object-cover" />
                <a 
                  href={story.coverUrl} 
                  download="cover.png" 
                  className="absolute bottom-2 right-2 bg-black/60 hover:bg-black/80 text-white text-xs px-2 py-1 rounded backdrop-blur-sm transition-opacity opacity-0 group-hover:opacity-100"
                >
                  Download
                </a>
              </>
            ) : (
              <div className="w-full h-full bg-slate-800 flex flex-col items-center justify-center p-4 text-center">
                <span className="text-4xl mb-4">🎨</span>
                <p className="text-slate-400 text-sm mb-4">No cover art generated yet.</p>
                <Button 
                  onClick={onGenerateCover} 
                  isLoading={generatingCover}
                  variant="primary"
                  className="w-full"
                >
                  Generate Cover
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Story Meta */}
        <div className="md:col-span-2 space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 mb-2">
                {story.title}
              </h1>
              <div className="flex gap-2 mb-4">
                <span className="px-2 py-1 bg-indigo-500/20 text-indigo-300 text-xs rounded border border-indigo-500/30">
                  {story.style}
                </span>
                <span className="px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded border border-purple-500/30">
                  {story.scenes.length} Scenes
                </span>
              </div>
            </div>
            <Button onClick={onReset} variant="ghost">New Story</Button>
          </div>

          <div className="bg-slate-800/40 p-6 rounded-lg border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-2">Synopsis</h3>
            <p className="text-slate-300 leading-relaxed text-lg">{story.synopsis}</p>
          </div>
        </div>
      </div>

      {/* Characters Section */}
      <div className="border-t border-slate-700 pt-8">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <span className="bg-pink-600 w-8 h-8 rounded-full flex items-center justify-center text-sm">
                👥
            </span>
            Character Profiles
            </h2>
            {charactersMissingImages && (
                <Button 
                    onClick={onGenerateAllCharacterImages} 
                    isLoading={isGeneratingAnyCharacter}
                    variant="secondary"
                    className="text-xs"
                    disabled={isGeneratingAnyCharacter}
                >
                    {isGeneratingAnyCharacter ? 'Generating Models...' : 'Generate All Models'}
                </Button>
            )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {story.characters.map((char, idx) => (
            <CharacterCard 
                key={idx}
                character={char}
                style={story.style}
                isGenerating={generatingCharacterIndices.includes(idx)}
                onGenerateImage={() => onGenerateCharacterImage(idx)}
                onImageUpload={(imageUrl) => onCharacterImageUpload(idx, imageUrl)}
                onUpdateTraits={(traits) => onUpdateCharacterTraits(idx, traits)}
            />
          ))}
        </div>
      </div>

      {/* Scenes Timeline */}
      <div className="border-t border-slate-700 pt-8">
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
          <span className="bg-indigo-600 w-8 h-8 rounded-full flex items-center justify-center text-sm">
            ▶
          </span>
          Story Scenes
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {story.scenes.map((scene) => (
            <SceneCard 
              key={scene.id} 
              scene={scene}
              isGenerating={generatingSceneIds.includes(scene.id)}
              onGenerateVideo={onGenerateSceneVideo}
            />
          ))}
        </div>
      </div>

    </div>
  );
};

export default StoryDashboard;