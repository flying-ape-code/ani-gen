import React, { useState, useRef } from 'react';
import { Character, AnimeStyle } from '../types';
import Button from './Button';

interface CharacterCardProps {
  character: Character;
  style: AnimeStyle;
  isGenerating: boolean;
  onGenerateImage: () => void;
  onImageUpload: (imageUrl: string) => void;
  onUpdateTraits: (newTraits: string) => void;
}

const CharacterCard: React.FC<CharacterCardProps> = ({
  character,
  style,
  isGenerating,
  onGenerateImage,
  onImageUpload,
  onUpdateTraits
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [traits, setTraits] = useState(character.visualTraits);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    onUpdateTraits(traits);
    setIsEditing(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onImageUpload(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="bg-slate-800/60 rounded-xl border border-slate-700 overflow-hidden flex flex-col h-full hover:border-indigo-500/50 transition-all hover:shadow-lg">
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        onChange={handleFileChange}
      />

      {/* Image Section */}
      <div className="relative aspect-[3/4] bg-slate-900 group">
        {character.imageUrl ? (
          <>
            <img 
              src={character.imageUrl} 
              alt={character.name} 
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center backdrop-blur-sm gap-2">
                <Button 
                    variant="secondary" 
                    onClick={onGenerateImage}
                    isLoading={isGenerating}
                >
                    Regenerate Model
                </Button>
                <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs text-white/80 hover:text-white underline"
                >
                    Upload Custom Image
                </button>
            </div>
            <a 
                href={character.imageUrl} 
                download={`${character.name}_model.png`}
                className="absolute bottom-2 right-2 bg-black/60 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-sm transition-opacity opacity-0 group-hover:opacity-100"
                title="Download"
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
            </a>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-3xl shadow-lg ring-4 ring-slate-800/50">
              {character.name.charAt(0)}
            </div>
            <Button 
                onClick={onGenerateImage} 
                isLoading={isGenerating}
                variant="secondary"
                className="text-xs"
            >
                Generate Model
            </Button>
            <button
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-slate-400 hover:text-white underline mt-2"
            >
                Or upload image
            </button>
          </div>
        )}
        
        {isGenerating && !character.imageUrl && (
             <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
                <div className="flex flex-col items-center gap-2">
                    <svg className="animate-spin h-8 w-8 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-white text-xs font-medium">Generating...</span>
                </div>
            </div>
        )}
      </div>

      <div className="p-5 flex flex-col flex-grow space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700/50 pb-3">
          <div className="font-bold text-indigo-200 text-xl">{character.name}</div>
        </div>

        {/* Role & Personality */}
        <div className="grid grid-cols-1 gap-3">
           <div>
              <h4 className="text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                Role
              </h4>
              <p className="text-sm font-medium text-white">{character.role}</p>
           </div>
           <div>
              <h4 className="text-[10px] uppercase font-bold text-slate-500 mb-1 tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-500"></span>
                Personality
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed line-clamp-2 hover:line-clamp-none transition-all">{character.personality}</p>
           </div>
        </div>

        {/* Visual Traits (Editable) */}
        <div className="flex-grow">
          <div className="flex justify-between items-center mb-1.5">
            <h4 className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span>
                Visual Traits
            </h4>
            {!isEditing ? (
                <button 
                    onClick={() => setIsEditing(true)}
                    className="text-slate-400 hover:text-white transition-colors p-1"
                    title="Edit Visual Traits"
                >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                </button>
            ) : (
                <div className="flex gap-2">
                    <button 
                        onClick={() => { setIsEditing(false); setTraits(character.visualTraits); }}
                        className="text-red-400 hover:text-red-300 text-[10px] uppercase font-bold"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={handleSave}
                        className="text-indigo-400 hover:text-indigo-300 text-[10px] uppercase font-bold"
                    >
                        Save
                    </button>
                </div>
            )}
          </div>
          
          {isEditing ? (
            <textarea
                value={traits}
                onChange={(e) => setTraits(e.target.value)}
                className="w-full h-24 bg-slate-900/80 border border-indigo-500/50 rounded-lg p-2 text-xs text-white resize-none focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Describe character appearance..."
            />
          ) : (
            <p className="text-xs text-slate-400 italic leading-relaxed bg-black/20 p-3 rounded-lg border border-white/5">
                {character.visualTraits}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default CharacterCard;