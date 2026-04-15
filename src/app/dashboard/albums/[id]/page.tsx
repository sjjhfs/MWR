
"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Upload, FileUp, Sparkles, X, Check, Loader2, Wand2, RotateCcw, Edit2, SearchX, AlertTriangle } from 'lucide-react';
import { useState, useRef, useCallback } from 'react';
import { suggestImageFilename } from '@/ai/flows/suggest-image-filename-flow';
import { suggestAlbumName } from '@/ai/flows/suggest-album-name-flow';
import { Input } from '@/components/ui/input';
import { useCollection, useFirestore, useMemoFirebase, useDoc, useUser } from '@/firebase';
import { doc, collection, increment } from 'firebase/firestore';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Badge } from '@/components/ui/badge';
import { RenameAlbumDialog } from '@/components/vault/RenameAlbumDialog';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface PendingUpload {
  file: File;
  preview: string;
  thumbnail: string;
  suggestedName: string;
  manualName: string;
  status: 'pending' | 'analyzing' | 'ready';
  isTooLarge: boolean;
}

/**
 * Compresses an image to fit within specific byte size limits (1MB for Firestore).
 */
async function processImageForVault(dataUrl: string, targetWidth?: number, quality = 0.95): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (targetWidth && width > targetWidth) {
        height = (targetWidth / width) * height;
        width = targetWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      
      let result = canvas.toDataURL('image/jpeg', quality);
      
      // If still too large for Firestore (1MB limit), try lowering quality/size
      if (result.length > 1020000) {
        if (quality > 0.6) {
          resolve(processImageForVault(dataUrl, targetWidth, quality - 0.1));
        } else {
          const newWidth = Math.floor((targetWidth || width) * 0.8);
          resolve(processImageForVault(dataUrl, newWidth, 0.7));
        }
      } else {
        resolve(result);
      }
    };
  });
}

/**
 * Generates a visual thumbnail for a video file.
 */
async function generateVideoThumbnail(file: File): Promise<string> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    
    video.onloadedmetadata = () => {
      video.currentTime = 1;
    };

    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const thumbnail = canvas.toDataURL('image/jpeg', 0.9);
      URL.revokeObjectURL(url);
      resolve(thumbnail);
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
  });
}

export default function AlbumDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const artistId = searchParams.get('artistId');
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';

  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [batchSuggestion, setBatchSuggestion] = useState<string>('');
  const [isAnalyzingBatch, setIsAnalyzingBatch] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const albumRef = useMemoFirebase(() => {
    if (!db || !artistId || !id) return null;
    return doc(db, 'artists', artistId, 'albums', id as string);
  }, [db, artistId, id]);

  const { data: albumData } = useDoc(albumRef);

  const mediaQuery = useMemoFirebase(() => {
    if (!db || !artistId || !id || !user) return null;
    return collection(db, 'artists', artistId, 'albums', id as string, 'media');
  }, [db, artistId, id, user]);

  const { data: albumMedia, isLoading: isMediaLoading } = useCollection(mediaQuery);

  const filteredMedia = albumMedia?.filter(item => 
    item.filename.toLowerCase().includes(searchQuery)
  );

  const analyzeIndividual = useCallback(async (idx: number, preview: string, fileName: string) => {
    setPendingUploads(prev => prev.map((p, i) => i === idx ? { ...p, status: 'analyzing' } : p));
    try {
      const res = await suggestImageFilename({ imageDataUri: preview });
      setPendingUploads(prev => prev.map((p, i) => 
        i === idx ? { ...p, suggestedName: res.suggestedFilename, manualName: res.suggestedFilename, status: 'ready' } : p
      ));
    } catch (e) {
      setPendingUploads(prev => prev.map((p, i) => 
        i === idx ? { ...p, manualName: fileName, status: 'ready' } : p
      ));
    }
  }, []);

  const analyzeBatch = useCallback(async (items: PendingUpload[]) => {
    setIsAnalyzingBatch(true);
    const mediaForBatch = items
      .filter(item => item.file.type.startsWith('image/'))
      .slice(0, 4)
      .map(item => ({ url: item.preview, contentType: item.file.type }));

    if (mediaForBatch.length === 0) {
      setBatchSuggestion('Mixed Assets');
      setIsAnalyzingBatch(false);
      return;
    }

    try {
      const res = await suggestAlbumName({ media: mediaForBatch });
      setBatchSuggestion(res.albumName || 'Fashion Collection');
    } catch (e) {
      setBatchSuggestion('Fashion Collection');
    } finally {
      setIsAnalyzingBatch(false);
    }
  }, []);

  const processFiles = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    setIsUploading(true);
    
    const processedFiles = await Promise.all(files.map(async (file) => {
      const reader = new FileReader();
      const promise = new Promise<string>((resolve) => {
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });

      let base64Data = await promise;
      let optimizedPreview = base64Data;
      let thumbnail = '';
      let isTooLarge = false;

      if (file.type.startsWith('image/')) {
        optimizedPreview = await processImageForVault(base64Data);
        if (optimizedPreview.length > 1048576) isTooLarge = true;
      } else if (file.type.startsWith('video/')) {
        thumbnail = await generateVideoThumbnail(file);
        // Note: Real video files cannot be stored in Firestore if >1MB
        // We warn the user, but still try to save the thumbnail/metadata
        if (file.size > 1024 * 1024) isTooLarge = true;
      }

      return {
        file,
        preview: optimizedPreview,
        thumbnail: thumbnail || optimizedPreview,
        suggestedName: '',
        manualName: file.name.toLowerCase().replace(/\s/g, '_'),
        status: 'analyzing' as const,
        isTooLarge
      };
    }));

    setPendingUploads(processedFiles);

    processedFiles.forEach((item, idx) => {
      if (item.file.type.startsWith('image/')) {
        analyzeIndividual(idx, item.preview, item.file.name);
      } else {
        setPendingUploads(prev => prev.map((p, i) => i === idx ? { ...p, status: 'ready' } : p));
      }
    });

    if (files.length > 1) analyzeBatch(processedFiles);
  }, [analyzeIndividual, analyzeBatch]);

  const handleSaveUploads = () => {
    if (!db || !artistId || !id) return;

    const validUploads = pendingUploads.filter(item => !item.isTooLarge);
    if (validUploads.length === 0) {
      toast({ variant: "destructive", title: "Upload Blocked", description: "All selected files exceed the 1MB vault limit." });
      return;
    }

    const mediaCol = collection(db, 'artists', artistId, 'albums', id as string, 'media');
    const albumDocRef = doc(db, 'artists', artistId, 'albums', id as string);
    const baseTime = Date.now();

    validUploads.forEach((item, index) => {
      const mediaId = Math.random().toString(36).substr(2, 9);
      const timestamp = new Date(baseTime + (index * 10)).toISOString();
      
      const mediaData = {
        id: mediaId,
        artistId: artistId,
        albumId: id,
        originalFilename: item.file.name,
        filename: item.manualName,
        mediaType: item.file.type.startsWith('video/') ? 'video' : 'image',
        url: item.preview, 
        thumbnailUrl: item.thumbnail,
        fileSize: item.file.size,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      addDocumentNonBlocking(mediaCol, mediaData);

      if (index === 0 && (!albumData?.coverUrl)) {
        updateDocumentNonBlocking(albumDocRef, {
          coverMediaId: mediaId,
          coverUrl: item.thumbnail,
          updatedAt: timestamp
        });
      }
    });
    
    updateDocumentNonBlocking(albumDocRef, {
      mediaCount: increment(validUploads.length),
      updatedAt: new Date().toISOString()
    });

    toast({ title: "Sync Started", description: `Saving ${validUploads.length} assets to vault.` });
    setPendingUploads([]);
    setIsUploading(false);
  };

  return (
    <DashboardLayout>
      <div 
        className="relative min-h-[calc(100vh-12rem)] space-y-8"
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); processFiles(Array.from(e.dataTransfer.files)); }}
      >
        {isDragging && (
          <div className="fixed inset-0 z-[60] bg-primary/10 backdrop-blur-sm border-4 border-dashed border-primary m-4 rounded-3xl flex items-center justify-center pointer-events-none transition-all">
            <div className="bg-black/80 p-8 rounded-full shadow-2xl flex flex-col items-center gap-4">
              <Upload className="w-12 h-12 text-primary animate-bounce" />
              <p className="text-xl font-bold text-white uppercase tracking-widest">Drop to Upload</p>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => router.back()} className="w-10 h-10 p-0 rounded-full hover:bg-white/5">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="group cursor-pointer" onClick={() => setShowRenameDialog(true)}>
              <div className="flex items-center gap-2 text-muted-foreground text-xs font-bold uppercase tracking-widest">
                <span>Vault Collection</span>
              </div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-4xl font-headline font-bold text-white tracking-tight">
                  {albumData?.name || 'Loading...'}
                </h1>
                <Edit2 className="w-4 h-4 text-white/20 group-hover:text-primary transition-colors" />
              </div>
            </div>
          </div>
          <div className="sm:ml-auto">
            <Button onClick={() => fileInputRef.current?.click()} className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2">
              <Upload className="w-4 h-4" />
              Upload Assets
            </Button>
            <input type="file" multiple className="hidden" ref={fileInputRef} onChange={(e) => processFiles(Array.from(e.target.files || []))} accept="image/*,video/*" />
          </div>
        </div>

        {isUploading && (
          <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center p-8">
            <div className="bg-mwr-card border border-white/10 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
              <div className="p-6 border-b border-white/5 flex items-center justify-between">
                <h3 className="text-xl font-bold text-white">Finalize Upload Order</h3>
                <Button variant="ghost" size="icon" onClick={() => { setPendingUploads([]); setIsUploading(false); }}>
                  <X className="w-5 h-5 text-white" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {pendingUploads.map((item, idx) => (
                  <div key={idx} className={cn(
                    "flex gap-4 p-4 rounded-2xl border transition-all items-center",
                    item.isTooLarge ? "bg-destructive/5 border-destructive/20" : "bg-white/5 border-white/5"
                  )}>
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-black">
                      <img src={item.thumbnail} className="object-cover w-full h-full" alt="preview" />
                      {item.status === 'analyzing' && <div className="absolute inset-0 bg-black/60 flex items-center justify-center"><Loader2 className="w-4 h-4 text-primary animate-spin" /></div>}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">
                          {item.file.type.startsWith('video/') ? 'Video' : 'Image'} • {(item.file.size / (1024 * 1024)).toFixed(2)}MB
                        </span>
                      </div>
                      <Input value={item.manualName} onChange={(e) => setPendingUploads(prev => prev.map((p, i) => i === idx ? { ...p, manualName: e.target.value.toLowerCase().replace(/\s/g, '_') } : p))} className="bg-black/20 border-white/10 text-white" />
                      {item.isTooLarge && <span className="text-[9px] text-destructive font-bold uppercase flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Exceeds 1MB vault limit.</span>}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-6 border-t border-white/5 flex justify-end gap-3">
                <Button variant="ghost" onClick={() => { setPendingUploads([]); setIsUploading(false); }}>Cancel</Button>
                <Button onClick={handleSaveUploads} disabled={pendingUploads.length === 0 || pendingUploads.every(i => i.isTooLarge)} className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold">
                  <Check className="w-4 h-4 mr-2" /> Finalize Assets
                </Button>
              </div>
            </div>
          </div>
        )}

        {isMediaLoading ? (
          <div className="flex justify-center p-12"><Loader2 className="w-6 h-6 text-primary animate-spin" /></div>
        ) : !albumMedia || albumMedia.length === 0 ? (
          <div className="min-h-[40vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center" onClick={() => fileInputRef.current?.click()}>
            <FileUp className="w-8 h-8 text-muted-foreground mb-4" />
            <h3 className="text-xl font-bold mb-2 text-white">Empty Vault</h3>
            <p className="text-sm text-muted-foreground">Upload images or videos (max 1MB) to begin.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredMedia?.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((item, index) => (
              <MediaCard key={item.id} media={item} artistId={artistId!} isCover={albumData?.coverMediaId === item.id} index={index} onView={setViewerIndex} />
            ))}
          </div>
        )}

        <MediaViewer isOpen={viewerIndex !== null} onClose={() => setViewerIndex(null)} mediaList={filteredMedia || []} currentIndex={viewerIndex || 0} onIndexChange={setViewerIndex} />
        {albumData && artistId && <RenameAlbumDialog open={showRenameDialog} onOpenChange={setShowRenameDialog} album={{ id: id as string, name: albumData.name, artistId: artistId }} />}
      </div>
    </DashboardLayout>
  );
}
