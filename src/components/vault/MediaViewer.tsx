
"use client";

import { ChevronLeft, ChevronRight, X, Minimize, Maximize } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useEffect, useCallback, useState, useRef } from 'react';
import { cn } from '@/lib/utils';

interface MediaViewerProps {
  isOpen: boolean;
  onClose: () => void;
  mediaList: any[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
}

export function MediaViewer({ isOpen, onClose, mediaList, currentIndex, onIndexChange }: MediaViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const media = mediaList[currentIndex];

  const handleNext = useCallback(() => {
    if (currentIndex < mediaList.length - 1) {
      onIndexChange(currentIndex + 1);
    }
  }, [currentIndex, mediaList.length, onIndexChange]);

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      onIndexChange(currentIndex - 1);
    }
  }, [currentIndex, onIndexChange]);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrevious();
      if (e.key === 'Escape' && !isFullscreen) onClose();
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isFullscreen, handleNext, handlePrevious, onClose, toggleFullscreen]);

  if (!media) return null;

  const isVideo = media.mediaType === 'video';
  const displayUrl = media.url;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[98vw] h-[95vh] p-0 bg-white/5 backdrop-blur-3xl border border-white/20 overflow-hidden flex flex-col shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-all duration-700 rounded-[2rem]">
        {/* Floating Top Header */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[60] w-fit min-w-[200px]">
          <div className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-2xl px-6 h-14 flex items-center justify-between gap-8 shadow-xl">
             <div className="flex items-center gap-3">
               <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/40">Segment /</span>
               <span className="text-sm font-bold text-white tabular-nums">{currentIndex + 1} of {mediaList.length}</span>
             </div>
             <div className="flex items-center gap-2">
               <Button 
                variant="ghost" 
                size="icon" 
                onClick={onClose} 
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all"
               >
                <X className="w-5 h-5" />
               </Button>
             </div>
          </div>
        </div>

        <div 
          ref={containerRef} 
          className={cn(
            "flex-1 relative flex items-center justify-center overflow-hidden transition-all",
            !isFullscreen ? "p-4 md:p-12" : "p-0"
          )}
        >
          {/* Liquid Side Navigation */}
          <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none z-[55]">
            <Button
              variant="ghost"
              size="icon"
              disabled={currentIndex === 0}
              onClick={handlePrevious}
              className={cn(
                "w-16 h-16 rounded-full bg-white/5 backdrop-blur-2xl border border-white/10 text-white pointer-events-auto transition-all group",
                currentIndex === 0 ? "opacity-0" : "hover:bg-white/20 hover:border-white/30 hover:scale-110 shadow-2xl"
              )}
            >
              <ChevronLeft className="w-8 h-8 transition-transform group-hover:-translate-x-1" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={currentIndex === mediaList.length - 1}
              onClick={handleNext}
              className={cn(
                "w-16 h-16 rounded-full bg-white/5 backdrop-blur-2xl border border-white/10 text-white pointer-events-auto transition-all group",
                currentIndex === mediaList.length - 1 ? "opacity-0" : "hover:bg-white/20 hover:border-white/30 hover:scale-110 shadow-2xl"
              )}
            >
              <ChevronRight className="w-8 h-8 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>

          {isFullscreen && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleFullscreen} 
              className="absolute top-24 left-1/2 -translate-x-1/2 z-[60] bg-white/10 backdrop-blur-xl hover:bg-white/20 text-white rounded-xl px-6 h-12 border border-white/20 pointer-events-auto gap-3 font-bold uppercase tracking-widest text-[10px] shadow-2xl transition-all"
            >
              <Minimize className="w-4 h-4" />
              Minimize View
            </Button>
          )}

          <div className="w-full h-full flex items-center justify-center relative">
            {isVideo ? (
              <video 
                key={media.url}
                src={media.url} 
                controls 
                autoPlay 
                className="max-h-full max-w-full object-contain rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
              />
            ) : (
              <img 
                key={displayUrl}
                src={displayUrl} 
                alt="Vault Asset" 
                className="max-h-full max-w-full object-contain rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition-all duration-700"
              />
            )}
          </div>
        </div>

        {/* Floating Bottom Info Bar */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[60] w-fit">
          <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-2xl px-8 h-16 flex items-center gap-12 shadow-2xl">
            <div className="flex items-center gap-8">
              <div className="flex flex-col">
                <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/30 mb-0.5">Capture Date</span>
                <span className="text-xs font-bold text-white tabular-nums">{new Date(media.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="h-4 w-px bg-white/10" />
              <div className="flex flex-col">
                <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/30 mb-0.5">Asset Magnitude</span>
                <span className="text-xs font-bold text-white tabular-nums">{(media.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={toggleFullscreen} 
                className="h-10 px-4 bg-white/5 hover:bg-white/10 text-white/40 hover:text-white text-[9px] uppercase font-bold tracking-[0.2em] gap-2 rounded-xl transition-all border border-white/5"
              >
                {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
                {isFullscreen ? "Standard" : "Fullscreen"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
