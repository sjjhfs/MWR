"use client";

import { ChevronLeft, ChevronRight, X, Maximize2, AlertCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface MediaViewerProps {
  isOpen: boolean;
  onClose: () => void;
  mediaList: any[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
}

export function MediaViewer({ isOpen, onClose, mediaList, currentIndex, onIndexChange }: MediaViewerProps) {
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrevious();
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleNext, handlePrevious, onClose]);

  if (!media) return null;

  const isVideo = media.mediaType === 'video';
  const isTemporary = media.url?.startsWith('blob:');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-black/95 border-white/10 overflow-hidden flex flex-col">
        <DialogHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between space-y-0">
          <DialogTitle className="text-white text-lg font-bold truncate pr-8">
            {media.filename}
          </DialogTitle>
          <div className="flex items-center gap-4 text-xs text-white/40 font-medium">
            <span>{currentIndex + 1} / {mediaList.length}</span>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 text-white/60 hover:text-white">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 relative flex items-center justify-center p-4 min-h-[60vh]">
          {/* Navigation Buttons */}
          <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none z-10">
            <Button
              variant="ghost"
              size="icon"
              disabled={currentIndex === 0}
              onClick={handlePrevious}
              className={cn(
                "w-12 h-12 rounded-full bg-black/20 backdrop-blur-md border border-white/10 text-white pointer-events-auto transition-all",
                currentIndex === 0 ? "opacity-0" : "hover:bg-primary hover:border-primary"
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
                currentIndex === mediaList.length - 1 ? "opacity-0" : "hover:bg-primary hover:border-primary"
              )}
            >
              <ChevronRight className="w-8 h-8" />
            </Button>
          </div>

          {isTemporary ? (
            <div className="flex flex-col items-center justify-center p-12 text-center">
              <AlertCircle className="w-16 h-16 text-destructive mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Media Expired</h3>
              <p className="text-sm text-white/60 max-w-xs">This was a temporary session file and is no longer available. Please re-upload this asset to the vault.</p>
            </div>
          ) : isVideo ? (
            <video 
              key={media.url}
              src={media.url} 
              controls 
              autoPlay 
              className="max-w-full max-h-[75vh] rounded-lg shadow-2xl"
            />
          ) : (
            <img 
              key={media.url}
              src={media.url} 
              alt={media.filename} 
              className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-2xl"
              onError={(e) => {
                e.currentTarget.src = "https://picsum.photos/seed/broken/1200/800";
              }}
            />
          )}
        </div>

        <div className="p-4 border-t border-white/10 bg-white/5 flex justify-between items-center">
          <div className="text-[10px] md:text-xs text-white/50 space-x-4 flex items-center">
            <span className="uppercase tracking-widest font-bold">Metadata</span>
            <span>Added: {new Date(media.createdAt).toLocaleDateString()}</span>
            <span>Size: {(media.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
            {isVideo && <Badge variant="secondary" className="bg-primary/20 text-primary border-none text-[10px]">VIDEO</Badge>}
          </div>
          <p className="hidden md:block text-[10px] text-white/30 font-bold uppercase tracking-widest">
            Use Arrow Keys to Navigate
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
