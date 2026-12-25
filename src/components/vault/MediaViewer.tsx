"use client";

import { ChevronLeft, ChevronRight, X, Minimize, Maximize } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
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
      <DialogContent 
        className={cn(
          "p-0 bg-slate-950/20 backdrop-blur-3xl border-slate-200/10 overflow-hidden flex flex-col transition-all duration-500 shadow-2xl",
          isFullscreen 
            ? "max-w-none w-screen h-screen rounded-none border-none left-0 top-0 translate-x-0 translate-y-0" 
            : "max-w-[95vw] h-[90vh] rounded-[2rem] left-[50%] top-[50%] translate-x-[-50%] translate-y-[-50%]"
        )}
      >
        {/* Isolated Top Right Exit Portal */}
        <div className={cn(
          "absolute z-[60] flex items-center justify-center transition-all duration-500",
          isFullscreen ? "top-8 right-8" : "top-8 right-8"
        )}>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onClose} 
            className="w-12 h-12 rounded-2xl bg-slate-900/40 backdrop-blur-2xl border border-slate-200/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all shadow-2xl"
          >
            <X className="w-6 h-6" />
          </Button>
        </div>

        <div 
          ref={containerRef} 
          className={cn(
            "flex-1 relative flex items-center justify-center overflow-hidden transition-all bg-transparent",
            isFullscreen ? "p-0" : "p-4 md:p-12"
          )}
        >
          {/* Edge-Optimized Side Navigation */}
          <div className={cn(
            "absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none z-[55]",
            isFullscreen ? "px-4" : "px-8"
          )}>
            <Button
              variant="ghost"
              size="icon"
              disabled={currentIndex === 0}
              onClick={handlePrevious}
              className={cn(
                "w-14 h-14 rounded-full bg-slate-900/20 backdrop-blur-xl border border-slate-200/5 text-slate-200 pointer-events-auto transition-all group",
                currentIndex === 0 ? "opacity-0" : "hover:bg-slate-900/40 hover:border-blue-400/20 hover:scale-110 shadow-2xl"
              )}
            >
              <ChevronLeft className="w-7 h-7 transition-transform group-hover:-translate-x-1" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={currentIndex === mediaList.length - 1}
              onClick={handleNext}
              className={cn(
                "w-14 h-14 rounded-full bg-slate-900/20 backdrop-blur-xl border border-slate-200/5 text-slate-200 pointer-events-auto transition-all group",
                currentIndex === mediaList.length - 1 ? "opacity-0" : "hover:bg-slate-900/40 hover:border-blue-400/20 hover:scale-110 shadow-2xl"
              )}
            >
              <ChevronRight className="w-7 h-7 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>

          <div className="w-full h-full flex items-center justify-center relative">
            {isVideo ? (
              <video 
                key={media.url}
                src={media.url} 
                controls 
                autoPlay 
                className={cn(
                  "max-h-full max-w-full object-contain shadow-2xl transition-all",
                  !isFullscreen && "rounded-2xl"
                )}
              />
            ) : (
              <img 
                key={displayUrl}
                src={displayUrl} 
                alt="Vault Asset" 
                className={cn(
                  "max-h-full max-w-full object-contain shadow-2xl transition-all duration-500",
                  !isFullscreen && "rounded-2xl"
                )}
              />
            )}
          </div>
        </div>

        {/* Unified Bottom Control Hub - Cool Liquid Glass */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[60]">
          <div className="bg-slate-900/40 backdrop-blur-2xl border border-slate-200/10 rounded-full px-6 h-14 flex items-center gap-6 shadow-2xl">
            {/* Segment Counter */}
            <div className="flex flex-col">
              <span className="text-[7px] font-bold uppercase tracking-[0.2em] text-slate-500">Vault Segment</span>
              <span className="text-[10px] font-bold text-slate-200 tabular-nums">{currentIndex + 1} / {mediaList.length}</span>
            </div>

            <div className="w-px h-4 bg-slate-200/10" />

            {/* Metadata Fields */}
            <div className="flex items-center gap-6">
              <div className="flex flex-col">
                <span className="text-[7px] font-bold uppercase tracking-[0.2em] text-slate-500">Capture</span>
                <span className="text-[10px] font-bold text-slate-300 tabular-nums">{new Date(media.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="h-4 w-px bg-slate-200/10" />
              <div className="flex flex-col">
                <span className="text-[7px] font-bold uppercase tracking-[0.2em] text-slate-500">Magnitude</span>
                <span className="text-[10px] font-bold text-slate-300 tabular-nums">{(media.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
            </div>
            
            <div className="w-px h-4 bg-slate-200/10" />

            {/* Controls */}
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleFullscreen} 
              className="h-8 px-4 bg-white/5 hover:bg-white/10 text-blue-400 hover:text-blue-300 text-[9px] uppercase font-bold tracking-[0.1em] gap-2 rounded-full transition-all border border-blue-400/10"
            >
              {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
              {isFullscreen ? "Standard" : "Fullscreen"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
