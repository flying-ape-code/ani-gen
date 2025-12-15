import React, { useState } from 'react';
import { AnimeStyle, AspectRatio } from '../types';
import { ASPECT_RATIOS } from '../constants';
import Button from './Button';

interface StoryInputProps {
  onGenerate: (prompt: string, style: AnimeStyle, ratio: AspectRatio) => void;
  isGenerating: boolean;
}

const StoryInput: React.FC<StoryInputProps> = ({ onGenerate, isGenerating }) => {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<AnimeStyle>(AnimeStyle.CHINESE_MODERN);
  const [ratio, setRatio] = useState<AspectRatio>(AspectRatio.LANDSCAPE);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim()) {
      onGenerate(prompt, style, ratio);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-slate-800/50 backdrop-blur-md border border-slate-700 rounded-xl shadow-2xl">
      <h2 className="text-2xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-indigo-400">
        Create Your Anime Story
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-slate-300 text-sm font-medium mb-2">
            Story Prompt
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., A cyberpunk hacker finds an ancient sword that whispers secrets of the future..."
            className="w-full h-32 bg-slate-900/50 border border-slate-700 rounded-lg p-4 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-slate-300 text-sm font-medium mb-2">
              Anime Style
            </label>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value as AnimeStyle)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-indigo-500"
            >
              {Object.values(AnimeStyle).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 text-sm font-medium mb-2">
              Aspect Ratio
            </label>
            <select
              value={ratio}
              onChange={(e) => setRatio(e.target.value as AspectRatio)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-indigo-500"
            >
              {ASPECT_RATIOS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <Button 
          type="submit" 
          isLoading={isGenerating} 
          className="w-full py-4 text-lg"
        >
          {isGenerating ? 'Weaving Story...' : 'Generate Story'}
        </Button>
      </form>
    </div>
  );
};

export default StoryInput;