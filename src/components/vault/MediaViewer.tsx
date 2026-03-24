"use client";

import { ChevronLeft, ChevronRight, X, Minimize, Maximize, Sparkles, Eraser, Loader2, AlertCircle, Download, RotateCcw } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useEffect, useCallback, useState, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { enhanceImage } from '@/ai/flows/enhance-image-flow';
import { removeWatermark } from '@/ai/flows/remove-watermark-flow';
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
  const [isRemovingWatermark, setIsRemovingWatermark] = useState(false);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [processType, setProcessType] = useState<'enhanced' | 'cleaned' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  const media = mediaList[currentIndex];

  const handleNext = useCallback(() => {
    if (currentIndex < mediaList.length - 1) {
      onIndexChange(currentIndex + 1);
      setProcessedUrl(null);
      setProcessType(null);
    }
  }, [currentIndex, mediaList.length, onIndexChange]);

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      onIndexChange(currentIndex - 1);
      setProcessedUrl(null);
      setProcessType(null);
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
    if (!media || isEnhancing || isRemovingWatermark) return;
    
    setIsEnhancing(true);
    try {
      const result = await enhanceImage({ imageDataUri: media.url });
      
      if (result.error) {
        const isQuotaError = result.error === 'AI_QUOTA_EXCEEDED';
        toast({
          variant: "destructive",
          title: isQuotaError ? "AI Quota Reached" : "Enhancement Failed",
          description: isQuotaError 
            ? "The AI model is currently at its daily limit. Please try again tomorrow." 
            : "Could not process the image at this time.",
        });
        return;
      }

      if (result.enhancedImageDataUri) {
        setProcessedUrl(result.enhancedImageDataUri);
        setProcessType('enhanced');
        toast({
          title: "Image Enhanced",
          description: "AI has successfully generated a high-quality version.",
        });
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "System Error",
        description: "An unexpected error occurred during processing.",
      });
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleRemoveWatermark = async () => {
    if (!media || isEnhancing || isRemovingWatermark) return;
    
    setIsRemovingWatermark(true);
    try {
      const result = await removeWatermark({ imageDataUri: media.url });
      
      if (result.error) {
        const isQuotaError = result.error === 'AI_QUOTA_EXCEEDED';
        toast({
          variant: "destructive",
          title: isQuotaError ? "AI Quota Reached" : "Removal Failed",
          description: isQuotaError 
            ? "The AI model is currently at its daily limit. Please try again tomorrow." 
            : "Could not remove watermarks at this time.",
        });
        return;
      }

      if (result.processedImageDataUri) {
        setProcessedUrl(result.processedImageDataUri);
        setProcessType('cleaned');
        toast({
          title: "Watermarks Removed",
          description: "AI has successfully cleaned the image.",
        });
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "System Error",
        description: "An unexpected error occurred during processing.",
      });
    } finally {
      setIsRemovingWatermark(false);
    }
  };

  const handleDownload = () => {
    const url = processedUrl || media.url;
    const link = document.createElement('a');
    link.href = url;
    link.download = `mwr_vault_${processType || 'original'}_${media.filename}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resetMedia = () => {
    setProcessedUrl(null);
    setProcessType(null);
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
      if (e.key === 'r' || e.key === 'R') handleRemoveWatermark();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isFullscreen, handleNext, handlePrevious, onClose, toggleFullscreen, handleEnhance, handleRemoveWatermark]);

  useEffect(() => {
    if (!isOpen) {
      setProcessedUrl(null);
      setProcessType(null);
      setIsEnhancing(false);
      setIsRemovingWatermark(false);
    }
  }, [isOpen]);

  if (!media) return null;

  const isVideo = media.mediaType === 'video';
  const isTemporary = media.url?.startsWith('blob:');
  const displayUrl = processedUrl || media.url;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[98vw] h-[95vh] p-0 bg-black/95 border-white/10 overflow-hidden flex flex-col shadow-[0_0_50px_rgba(0,0,0,1)]">
        <DialogHeader className="p-4 border-b border-white/10 flex flex-row items-center justify-between space-y-0 shrink-0 bg-black z-50">
          <DialogTitle className="text-white text-lg font-bold truncate pr-8">
            {media.filename}
            {processType === 'enhanced' && <Badge className="ml-2 bg-primary text-[10px] uppercase font-bold tracking-widest border-none">Enhanced</Badge>}
            {processType === 'cleaned' && <Badge className="ml-2 bg-secondary text-[10px] uppercase font-bold tracking-widest border-none">Cleaned</Badge>}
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
            "flex-1 relative flex items-center justify-center overflow-hidden bg-black transition-all",
            !isFullscreen ? "p-[5px]" : "p-0"
          )}
        >
          {/* Navigation Controls */}
          <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none z-20">
            <Button
              variant="ghost"
              size="icon"
              disabled={currentIndex === 0}
              onClick={handlePrevious}
              className={cn(
                "w-12 h-12 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white pointer-events-auto transition-all",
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
                "w-12 h-12 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white pointer-events-auto transition-all",
                currentIndex === mediaList.length - 1 ? "opacity-0" : "hover:bg-primary hover:border-primary shadow-xl"
              )}
            >
              <ChevronRight className="w-8 h-8" />
            </Button>
          </div>

          {/* Floating Exit Button for Fullscreen */}
          {isFullscreen && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleFullscreen} 
              className="absolute top-4 right-4 z-50 bg-black/50 hover:bg-black/80 text-white rounded-xl px-4 h-10 border border-white/10 pointer-events-auto gap-2 font-bold uppercase tracking-widest text-[10px] shadow-2xl"
            >
              <Minimize className="w-4 h-4" />
              Exit Fullscreen
            </Button>
          )}

          {/* Media Content */}
          <div className="w-full h-full flex items-center justify-center relative">
            {isTemporary ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <AlertCircle className="w-16 h-16 text-destructive mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">Media Expired</h3>
                <p className="text-sm text-white/60 max-w-xs">This was a temporary file and is no longer available.</p>
              </div>
            ) : isVideo ? (
              <video 
                key={media.url}
                src={media.url} 
                controls 
                autoPlay 
                className="max-h-full max-w-full object-contain rounded-md shadow-2xl"
              />
            ) : (
              <>
                <img 
                  key={displayUrl}
                  src={displayUrl} 
                  alt={media.filename} 
                  className="max-h-full max-w-full object-contain rounded-md shadow-2xl transition-all duration-500 ease-out"
                  onError={(e) => {
                    e.currentTarget.src = "https://picsum.photos/seed/broken/1200/800";
                  }}
                />
                {(isEnhancing || isRemovingWatermark) && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-md flex flex-col items-center justify-center gap-4 z-30">
                    <div className="relative">
                      <div className="w-16 h-16 border-4 border-primary/20 rounded-full animate-pulse" />
                      <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        {isEnhancing ? <Sparkles className="w-6 h-6 text-primary" /> : <Eraser className="w-6 h-6 text-primary" />}
                      </div>
                    </div>
                    <p className="text-sm font-bold text-white uppercase tracking-[0.2em] animate-pulse">
                      {isEnhancing ? 'AI Enhancing Asset' : 'AI Removing Watermarks'}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-white/10 bg-black flex justify-between items-center shrink-0 z-50">
          <div className="text-[10px] md:text-xs text-white/50 flex items-center gap-4">
            <span className="uppercase tracking-widest font-bold hidden sm:inline text-white/20">Metadata</span>
            <span className="tabular-nums">{new Date(media.createdAt).toLocaleDateString()}</span>
            <span className="tabular-nums">{(media.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
          </div>
          
          <div className="flex items-center gap-2 md:gap-4">
            {!isVideo && !isTemporary && (
              <>
                {processedUrl ? (
                  <>
                    <Button 
                      onClick={resetMedia}
                      size="sm"
                      variant="ghost"
                      className="text-white/40 hover:text-white font-bold gap-2 text-[10px] uppercase h-8 px-4"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Revert Original
                    </Button>
                    <Button 
                      onClick={handleDownload}
                      size="sm"
                      className="bg-green-600 hover:bg-green-500 text-white font-bold gap-2 text-[10px] uppercase h-8 px-4"
                    >
                      <Download className="w-3 h-3" />
                      Download Cleaned
                    </Button>
                  </>
                ) : (
                  <>
                    <Button 
                      onClick={handleRemoveWatermark}
                      disabled={isEnhancing || isRemovingWatermark}
                      size="sm"
                      variant="secondary"
                      className="bg-secondary hover:bg-secondary/90 text-secondary-foreground font-bold gap-2 text-[10px] uppercase h-8 px-4"
                    >
                      {isRemovingWatermark ? <Loader2 className="w-3 h-3 animate-spin" /> : <Eraser className="w-3 h-3" />}
                      Remove Watermark
                    </Button>
                    <Button 
                      onClick={handleEnhance}
                      disabled={isEnhancing || isRemovingWatermark}
                      size="sm"
                      className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2 text-[10px] uppercase h-8 px-4"
                    >
                      {isEnhancing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                      Enhance with AI
                    </Button>
                  </>
                )}
              </>
            )}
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
