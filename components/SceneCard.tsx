import React, { useRef, useEffect, useState } from 'react';
import { Scene } from '../types';
import Button from './Button';

interface SceneCardProps {
  scene: Scene;
  isGenerating: boolean;
  onGenerateVideo: (sceneId: number) => void;
}

const SceneCard: React.FC<SceneCardProps> = ({ scene, isGenerating, onGenerateVideo }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Synchronize Audio with Video
  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;

    if (!video || !audio || !scene.audioUrl) return;

    const handlePlay = () => {
      setIsPlaying(true);
      audio.play().catch(e => console.warn("Audio play blocked", e));
    };

    const handlePause = () => {
      setIsPlaying(false);
      audio.pause();
    };

    const handleSeek = () => {
      audio.currentTime = video.currentTime;
    };

    const handleEnded = () => {
      setIsPlaying(false);
      // Optional: Reset audio if needed
    };

    // Attempt to keep them in sync if they drift significantly
    const handleTimeUpdate = () => {
      const diff = Math.abs(video.currentTime - audio.currentTime);
      if (diff > 0.3) {
        audio.currentTime = video.currentTime;
      }
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('seeking', handleSeek);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('seeking', handleSeek);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('ended', handleEnded);
    };
  }, [scene.videoUrl, scene.audioUrl]);

  // Handle generating a safe filename
  const getSafeFilename = (ext: string) => {
    const safeTitle = scene.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    return `anigen_scene_${scene.id}_${safeTitle}.${ext}`;
  };

  const handleDownloadVideo = () => {
    if (!scene.videoUrl) return;
    const link = document.createElement('a');
    link.href = scene.videoUrl;
    link.download = getSafeFilename('mp4');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAudio = () => {
    if (!scene.audioUrl) return;
    const link = document.createElement('a');
    link.href = scene.audioUrl;
    link.download = getSafeFilename('wav');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden hover:border-slate-500 transition-colors flex flex-col h-full group">
      {/* Video / Placeholder Area */}
      <div className="aspect-video w-full bg-black relative flex items-center justify-center flex-shrink-0">
        {scene.videoUrl ? (
          <>
            <video 
              ref={videoRef}
              src={scene.videoUrl} 
              controls 
              className={`w-full h-full object-cover transition-opacity duration-300 ${isGenerating ? 'opacity-40' : 'opacity-100'}`}
              // Loop only if there is no audio narration to avoid awkward audio loops
              loop={!scene.audioUrl}
            />
            {scene.audioUrl && (
              <audio ref={audioRef} src={scene.audioUrl} preload="auto" />
            )}
            
            {/* Audio Indicator Overlay */}
            {scene.audioUrl && !isPlaying && !isGenerating && (
              <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
                </svg>
                <span className="text-[10px] text-white font-medium">Audio</span>
              </div>
            )}

            {isGenerating && (
              <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                <div className="bg-black/50 backdrop-blur-sm px-4 py-2 rounded-lg flex items-center gap-2">
                   <svg className="animate-spin h-5 w-5 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-white text-sm font-medium">Regenerating...</span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center p-6 opacity-60">
            <div className="mb-2 text-4xl">🎬</div>
            <p className="text-sm text-slate-400">Video not generated yet</p>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-3 flex flex-col flex-grow">
        <div className="flex justify-between items-start">
          <h4 className="font-bold text-white text-lg">Scene {scene.id}: {scene.title}</h4>
        </div>
        
        <div className="flex-grow space-y-2">
            <p className="text-slate-400 text-sm italic">"{scene.narration}"</p>
            <div className="text-xs text-slate-500 bg-slate-900/50 p-2 rounded border border-slate-700/30">
            <strong>Visual:</strong> {scene.visualDescription}
            </div>
        </div>

        <div className="flex justify-between items-center pt-3 border-t border-slate-700/50 mt-auto">
          <div className="flex -space-x-2">
             {scene.charactersInvolved.map((char, i) => (
               <div key={i} className="w-6 h-6 rounded-full bg-indigo-600 border border-slate-800 flex items-center justify-center text-[10px] text-white" title={char}>
                 {char.charAt(0)}
               </div>
             ))}
          </div>
          
          <div className="flex gap-2">
            {scene.videoUrl ? (
              <div className="flex items-center gap-2">
                 <Button
                    onClick={() => onGenerateVideo(scene.id)}
                    isLoading={isGenerating}
                    variant="secondary"
                    disabled={isGenerating}
                    className="text-xs py-1.5 px-2 h-8"
                    title="Regenerate Video & Audio"
                 >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                 </Button>

                 {scene.audioUrl ? (
                    <>
                        <Button
                            onClick={handleDownloadAudio}
                            variant="secondary"
                            disabled={isGenerating}
                            className="text-xs py-1.5 px-2 h-8"
                            title="Download Audio (WAV)"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                            </svg>
                        </Button>
                        <Button
                            onClick={handleDownloadVideo}
                            variant="primary"
                            disabled={isGenerating}
                            className="text-xs py-1.5 px-3 h-8 flex items-center gap-1.5"
                            title="Download Video (MP4)"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Video
                        </Button>
                    </>
                 ) : (
                    <Button
                        onClick={handleDownloadVideo}
                        variant="primary"
                        disabled={isGenerating}
                        className="text-xs py-1.5 px-3 h-8 flex items-center gap-1.5"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download
                    </Button>
                 )}
              </div>
            ) : (
              <Button 
                onClick={() => onGenerateVideo(scene.id)} 
                isLoading={isGenerating}
                variant="secondary"
                className="text-xs py-1.5 px-3 ml-auto"
              >
                {isGenerating ? 'Generating...' : 'Generate Video'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SceneCard;