"use client";

import { ChevronLeft, ChevronRight, X, Minimize, Maximize, Download } from 'lucide-react';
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

  const handleDownload = () => {
    if (!media) return;
    const url = media.url;
    const link = document.createElement('a');
    link.href = url;
    link.download = `mwr_vault_asset_${media.id}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
      <DialogContent className="max-w-[98vw] h-[95vh] p-0 bg-transparent backdrop-blur-3xl border-white/10 overflow-hidden flex flex-col shadow-2xl">
        <DialogHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between space-y-0 shrink-0 bg-transparent z-50">
          <DialogTitle className="text-white text-lg font-bold truncate pr-8">
            {/* Filename removed */}
          </DialogTitle>
          <div className="flex items-center gap-2 md:gap-4 text-xs text-white/40 font-medium">
            <span className="hidden sm:inline tabular-nums">{currentIndex + 1} / {mediaList.length}</span>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 text-white/60 hover:text-white hover:bg-white/10">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div 
          ref={containerRef} 
          className={cn(
            "flex-1 relative flex items-center justify-center overflow-hidden transition-all",
            !isFullscreen ? "p-[5px]" : "p-0"
          )}
        >
          <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none z-20">
            <Button
              variant="ghost"
              size="icon"
              disabled={currentIndex === 0}
              onClick={handlePrevious}
              className={cn(
                "w-12 h-12 rounded-full bg-black/20 backdrop-blur-md border border-white/10 text-white pointer-events-auto transition-all",
                currentIndex === 0 ? "opacity-0" : "hover:bg-primary hover:border-primary shadow-xl"
              )}
            >
              <ChevronLeft className="w-8 h-8" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={currentIndex === mediaList.length - 1}
              onClick={handleNext}
              className={cn(
                "w-12 h-12 rounded-full bg-black/20 backdrop-blur-md border border-white/10 text-white pointer-events-auto transition-all",
                currentIndex === mediaList.length - 1 ? "opacity-0" : "hover:bg-primary hover:border-primary shadow-xl"
              )}
            >
              <ChevronRight className="w-8 h-8" />
            </Button>
          </div>

          {isFullscreen && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleFullscreen} 
              className="absolute top-4 right-4 z-50 bg-black/30 hover:bg-black/60 text-white rounded-xl px-4 h-10 border border-white/10 pointer-events-auto gap-2 font-bold uppercase tracking-widest text-[10px] shadow-2xl"
            >
              <Minimize className="w-4 h-4" />
              Exit Fullscreen
            </Button>
          )}

          <div className="w-full h-full flex items-center justify-center relative">
            {isVideo ? (
              <video 
                key={media.url}
                src={media.url} 
                controls 
                autoPlay 
                className="max-h-full max-w-full object-contain rounded-md shadow-2xl"
              />
            ) : (
              <img 
                key={displayUrl}
                src={displayUrl} 
                alt="Vault Asset" 
                className="max-h-full max-w-full object-contain rounded-md shadow-2xl"
              />
            )}
          </div>
        </div>

        <div className="p-4 border-t border-white/10 bg-transparent flex justify-between items-center shrink-0 z-50">
          <div className="text-[10px] md:text-xs text-white/50 flex items-center gap-4">
            {/* Metadata label removed */}
            <span className="tabular-nums">{new Date(media.createdAt).toLocaleDateString()}</span>
            <span className="tabular-nums">{(media.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
          </div>
          
          <div className="flex items-center gap-2 md:gap-4">
            <Button 
              onClick={handleDownload}
              size="sm"
              variant="ghost"
              className="text-white/40 hover:text-white font-bold gap-2 text-[10px] uppercase h-8 px-4"
            >
              <Download className="w-3 h-3" />
              Download
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleFullscreen} 
              className="text-white/40 hover:text-white text-[10px] uppercase font-bold tracking-widest gap-2"
            >
              {isFullscreen ? <Minimize className="w-3 h-3" /> : <Maximize className="w-3 h-3" />}
              {isFullscreen ? "Exit Fullscreen" : "Fullscreen (F)"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}