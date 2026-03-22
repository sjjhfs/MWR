"use client";

import { ChevronLeft, ChevronRight, X, Maximize2, AlertCircle, Maximize, Minimize, Sparkles, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useEffect, useCallback, useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { enhanceImage } from '@/ai/flows/enhance-image-flow';
import { useToast } from '@/hooks/use-toast';

interface MediaViewerProps {
  isOpen: boolean;
  onClose: () => void;
  mediaList: any[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
}

export function MediaViewer({ isOpen, onClose, mediaList, currentIndex, onIndexChange }: MediaViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [enhancedUrl, setEnhancedUrl] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  const media = mediaList[currentIndex];

  const handleNext = useCallback(() => {
    if (currentIndex < mediaList.length - 1) {
      onIndexChange(currentIndex + 1);
      setEnhancedUrl(null);
    }
  }, [currentIndex, mediaList.length, onIndexChange]);

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      onIndexChange(currentIndex - 1);
      setEnhancedUrl(null);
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

  const handleEnhance = async () => {
    if (!media || isEnhancing) return;
    
    setIsEnhancing(true);
    try {
      const result = await enhanceImage({ imageDataUri: media.url });
      setEnhancedUrl(result.enhancedImageDataUri);
      toast({
        title: "Image Enhanced",
        description: "AI has successfully processed the high-quality version.",
      });
    } catch (error: any) {
      console.error("Enhancement failed:", error);
      const isQuotaError = error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED');
      
      toast({
        variant: "destructive",
        title: isQuotaError ? "AI Quota Reached" : "Enhancement Failed",
        description: isQuotaError 
          ? "The AI model is currently busy or out of quota. Please wait a moment and try again." 
          : "Could not process the image at this time.",
      });
    } finally {
      setIsEnhancing(false);
    }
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
      if (e.key === 'e' || e.key === 'E') handleEnhance();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isFullscreen, handleNext, handlePrevious, onClose, toggleFullscreen, handleEnhance]);

  // Reset states when closed
  useEffect(() => {
    if (!isOpen) {
      setEnhancedUrl(null);
      setIsEnhancing(false);
    }
  }, [isOpen]);

  if (!media) return null;

  const isVideo = media.mediaType === 'video';
  const isTemporary = media.url?.startsWith('blob:');
  const displayUrl = enhancedUrl || media.url;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[95vw] h-[90vh] p-0 bg-black/95 border-white/10 overflow-hidden flex flex-col">
        <DialogHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between space-y-0 shrink-0 bg-black">
          <DialogTitle className="text-white text-lg font-bold truncate pr-8">
            {media.filename}
            {enhancedUrl && <Badge className="ml-2 bg-primary text-[10px] uppercase">Enhanced</Badge>}
          </DialogTitle>
          <div className="flex items-center gap-2 md:gap-4 text-xs text-white/40 font-medium">
            <span>{currentIndex + 1} / {mediaList.length}</span>
            
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={toggleFullscreen} 
              className="h-8 w-8 text-white/60 hover:text-white"
              title={isFullscreen ? "Exit Fullscreen (F)" : "Enter Fullscreen (F)"}
            >
              {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
            </Button>

            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 text-white/60 hover:text-white">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div 
          ref={containerRef} 
          className={cn(
            "flex-1 relative flex items-center justify-center overflow-hidden bg-black transition-all",
            !isFullscreen && "p-2"
          )}
        >
          {/* Floating Navigation Buttons */}
          <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none z-10">
            <Button
              variant="ghost"
              size="icon"
              disabled={currentIndex === 0}
              onClick={handlePrevious}
              className={cn(
                "w-12 h-12 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white pointer-events-auto transition-all",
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
                "w-12 h-12 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white pointer-events-auto transition-all",
                currentIndex === mediaList.length - 1 ? "opacity-0" : "hover:bg-primary hover:border-primary"
              )}
            >
              <ChevronRight className="w-8 h-8" />
            </Button>
          </div>

          {/* Floating Exit Button for Fullscreen Mode */}
          {isFullscreen && (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={toggleFullscreen} 
              className="absolute top-4 right-4 z-50 bg-black/50 hover:bg-black/80 text-white rounded-full h-12 w-12 border border-white/10 pointer-events-auto"
              title="Exit Fullscreen (F)"
            >
              <Minimize className="w-8 h-8" />
            </Button>
          )}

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
              className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
            />
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              <img 
                key={displayUrl}
                src={displayUrl} 
                alt={media.filename} 
                className="max-h-full max-w-full object-contain rounded-lg shadow-2xl transition-all duration-500 ease-in-out"
                onError={(e) => {
                  e.currentTarget.src = "https://picsum.photos/seed/broken/1200/800";
                }}
              />
              {isEnhancing && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-4">
                  <Loader2 className="w-12 h-12 text-primary animate-spin" />
                  <p className="text-sm font-bold text-white uppercase tracking-widest animate-pulse">AI Enhancing Details...</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/10 bg-black flex justify-between items-center shrink-0">
          <div className="text-[10px] md:text-xs text-white/50 space-x-2 md:space-x-4 flex items-center">
            <span className="uppercase tracking-widest font-bold hidden sm:inline">Metadata</span>
            <span>{new Date(media.createdAt).toLocaleDateString()}</span>
            <span>{(media.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
            {isVideo && <Badge variant="secondary" className="bg-primary/20 text-primary border-none text-[10px]">VIDEO</Badge>}
          </div>
          
          <div className="flex items-center gap-4">
            {!isVideo && !isTemporary && !enhancedUrl && (
              <Button 
                onClick={handleEnhance}
                disabled={isEnhancing}
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2 text-[10px] uppercase h-8 px-4"
              >
                {isEnhancing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                Enhance with AI
              </Button>
            )}
            <p className="hidden md:block text-[10px] text-white/30 font-bold uppercase tracking-widest">
              Arrow Keys to Navigate • 'F' for Fullscreen • 'E' to Enhance
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}