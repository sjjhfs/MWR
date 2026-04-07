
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

interface PendingUpload {
  file: File;
  preview: string;
  thumbnail: string;
  suggestedName: string;
  manualName: string;
  status: 'pending' | 'analyzing' | 'ready';
  isTooLarge: boolean;
}

const MAX_FIRESTORE_SIZE = 1000000; // ~1MB Limit

async function compressImage(dataUrl: string, maxWidth = 1000, quality = 0.6): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toWav ? canvas.toDataURL('image/jpeg', quality) : canvas.toDataURL('image/jpeg', quality));
    };
  });
}

async function generateVideoThumbnail(file: File): Promise<string> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    
    video.onloadedmetadata = () => {
      video.currentTime = 1; // Seek to 1 second
    };

    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const thumbnail = canvas.toDataURL('image/jpeg', 0.5);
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

  const { data: albumData, isLoading: loadingAlbum } = useDoc(albumRef);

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
        i === idx ? { ...p, suggestedName: fileName, manualName: fileName, status: 'ready' } : p
      ));
    }
  }, []);

  const analyzeBatch = useCallback(async (items: PendingUpload[]) => {
    setIsAnalyzingBatch(true);
    const mediaForBatch = items
      .filter(item => item.file.type.startsWith('image/') && !item.isTooLarge)
      .slice(0, 4)
      .map(item => ({
        url: item.preview,
        contentType: item.file.type
      }));

    if (mediaForBatch.length === 0) {
      setBatchSuggestion('Mixed Collection');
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
    setBatchSuggestion('');
    
    const processedFiles = await Promise.all(files.map(async (file) => {
      const reader = new FileReader();
      const promise = new Promise<string>((resolve) => {
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });

      let base64Data = await promise;
      let thumbnail = '';

      if (file.type.startsWith('image/')) {
        thumbnail = await compressImage(base64Data, 300, 0.5);
        // Only compress full if it's very large
        if (base64Data.length > MAX_FIRESTORE_SIZE * 0.8) {
          base64Data = await compressImage(base64Data, 800, 0.6);
        }
      } else if (file.type.startsWith('video/')) {
        thumbnail = await generateVideoThumbnail(file);
      }

      const isTooLarge = base64Data.length > MAX_FIRESTORE_SIZE;

      return {
        file,
        preview: base64Data,
        thumbnail: thumbnail || base64Data,
        suggestedName: '',
        manualName: file.name,
        status: 'analyzing' as const,
        isTooLarge
      };
    }));

    setPendingUploads(processedFiles);

    processedFiles.forEach((item, idx) => {
      if (item.file.type.startsWith('image/') && !item.isTooLarge) {
        analyzeIndividual(idx, item.preview, item.file.name);
      } else {
        setPendingUploads(prev => prev.map((p, i) => i === idx ? { ...p, status: 'ready' } : p));
      }
    });

    if (files.length > 1) {
      analyzeBatch(processedFiles);
    }
  }, [analyzeIndividual, analyzeBatch]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    processFiles(files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  };

  const applyBatchTheme = () => {
    if (!batchSuggestion) return;
    const baseName = batchSuggestion.toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');
    setPendingUploads(prev => prev.map((item, idx) => ({
      ...item,
      manualName: `${baseName}_${idx + 1}.${item.file.type.split('/')[1] || 'jpg'}`
    })));
  };

  const handleSaveUploads = () => {
    if (!db || !artistId || !id) return;
    const mediaCol = collection(db, 'artists', artistId, 'albums', id as string, 'media');
    const albumRef = doc(db, 'artists', artistId, 'albums', id as string);

    // Filter out too large files to prevent silent failures
    const validUploads = pendingUploads.filter(item => !item.isTooLarge);

    validUploads.forEach((item, index) => {
      const mediaId = Math.random().toString(36).substr(2, 9);
      const mediaData = {
        id: mediaId,
        albumId: id,
        originalFilename: item.file.name,
        filename: item.manualName,
        mediaType: item.file.type.startsWith('video/') ? 'video' : 'image',
        url: item.preview, 
        thumbnailUrl: item.thumbnail,
        fileSize: item.file.size,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      addDocumentNonBlocking(mediaCol, mediaData);

      if (index === 0 && (!albumData?.coverUrl || albumData.coverUrl.startsWith('blob:'))) {
        updateDocumentNonBlocking(albumRef, {
          coverMediaId: mediaId,
          coverUrl: item.thumbnail,
          updatedAt: new Date().toISOString()
        });

        const artistRef = doc(db, 'artists', artistId);
        updateDocumentNonBlocking(artistRef, {
          artistCoverImageUrl: item.thumbnail,
          updatedAt: new Date().toISOString()
        });
      }
    });
    
    // Update album count and timestamp
    updateDocumentNonBlocking(albumRef, {
      mediaCount: increment(validUploads.length),
      updatedAt: new Date().toISOString()
    });

    setPendingUploads([]);
    setIsUploading(false);
  };

  if (loadingAlbum) {
    return (
      <DashboardLayout>
        <div className="h-[50vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!albumData) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center text-white">Album not found. Ensure you access albums via the artist gallery.</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div 
        className="relative min-h-[calc(100vh-12rem)] space-y-6 md:space-y-8"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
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
            <Button 
              variant="ghost" 
              onClick={() => router.back()}
              className="w-10 h-10 p-0 rounded-full hover:bg-white/5"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="group cursor-pointer" onClick={() => setShowRenameDialog(true)}>
              <div className="flex items-center gap-2 text-muted-foreground text-xs font-bold uppercase tracking-widest">
                <span>Vault Collection</span>
              </div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-4xl font-headline font-bold text-white tracking-tight truncate max-w-[200px] sm:max-w-md">
                  {albumData.name}
                </h1>
                <Edit2 className="w-4 h-4 text-white/20 group-hover:text-primary transition-colors" />
              </div>
            </div>
          </div>
          <div className="sm:ml-auto">
            <Button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2"
            >
              <Upload className="w-4 h-4" />
              Upload Outfit Assets
            </Button>
            <input 
              type="file" 
              multiple 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileSelect}
              accept="image/*,video/*"
            />
          </div>
        </div>

        {isUploading && (
          <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 md:p-8">
            <div className="bg-mwr-card border border-white/10 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="p-4 md:p-6 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-lg md:text-xl font-bold text-white">Fashion AI Analysis</h3>
                    <p className="text-[10px] md:text-xs text-muted-foreground">Generating outfit-based filenames and union themes.</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setPendingUploads([]); setIsUploading(false); }}>
                  <X className="w-5 h-5 text-white" />
                </Button>
              </div>

              {pendingUploads.some(u => u.isTooLarge) && (
                <div className="mx-4 md:mx-6 mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                  <div className="text-xs text-white/80">
                    <p className="font-bold text-destructive mb-1">Warning: High Capacity Files Detected</p>
                    <p>Some files exceed the 1MB Firestore limit and cannot be saved. Please compress them or choose smaller assets.</p>
                  </div>
                </div>
              )}

              {pendingUploads.length > 1 && (
                <div className="px-4 md:px-6 py-4 bg-primary/5 border-b border-white/5 flex flex-col sm:flex-row items-center gap-4">
                  <div className="flex-1 flex items-center gap-3">
                    <Wand2 className="w-5 h-5 text-primary shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-primary">Union Name Suggestion</p>
                        {!isAnalyzingBatch && (
                          <button 
                            onClick={() => analyzeBatch(pendingUploads)}
                            className="text-[10px] text-white/40 hover:text-primary flex items-center gap-1 transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" /> Regenerate Union
                          </button>
                        )}
                      </div>
                      {isAnalyzingBatch ? (
                        <div className="flex items-center gap-2">
                          <Loader2 className="w-3 h-3 animate-spin text-white/40" />
                          <span className="text-sm text-white/40 italic">Synthesizing collection theme...</span>
                        </div>
                      ) : (
                        <h4 className="text-white font-bold truncate">"{batchSuggestion || 'Analyzing...'}"</h4>
                      )}
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    disabled={!batchSuggestion || isAnalyzingBatch}
                    onClick={applyBatchTheme}
                    className="border-primary/20 hover:bg-primary/10 text-primary font-bold gap-2 text-xs"
                  >
                    Apply Union Name to All
                  </Button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
                {pendingUploads.map((item, idx) => (
                  <div key={idx} className={cn(
                    "flex gap-4 p-3 md:p-4 rounded-2xl border transition-all items-center",
                    item.isTooLarge ? "bg-destructive/5 border-destructive/20" : "bg-white/5 border-white/5"
                  )}>
                    <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-xl overflow-hidden flex-shrink-0 bg-black shadow-inner">
                      <img src={item.thumbnail} className="object-cover w-full h-full" alt="preview" />
                      {item.status === 'analyzing' && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <Loader2 className="w-4 h-4 text-primary animate-spin" />
                        </div>
                      )}
                      {item.isTooLarge && (
                        <div className="absolute inset-0 bg-destructive/40 flex items-center justify-center">
                          <AlertTriangle className="w-5 h-5 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-1 md:space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">
                          {item.file.type.startsWith('video/') ? 'Video Asset' : 'Outfit Filename'}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className={cn("text-[10px] font-mono", item.isTooLarge ? "text-destructive" : "text-white/40")}>
                            {(item.file.size / 1024).toFixed(0)}KB {item.isTooLarge && '/ Too Large'}
                          </span>
                        </div>
                      </div>
                      <Input 
                        value={item.manualName}
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase().replace(/\s/g, '_');
                          setPendingUploads(prev => prev.map((p, i) => i === idx ? { ...p, manualName: val } : p));
                        }}
                        className={cn(
                          "bg-black/20 border-white/10 text-white h-9 text-sm",
                          item.isTooLarge && "border-destructive/30"
                        )}
                        placeholder="fashion_title.jpg"
                      />
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => setPendingUploads(prev => prev.filter((_, i) => i !== idx))}
                      className="text-white/20 hover:text-destructive"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="p-4 md:p-6 border-t border-white/5 bg-white/[0.02] flex flex-col sm:flex-row justify-end gap-3">
                <Button variant="ghost" onClick={() => { setPendingUploads([]); setIsUploading(false); }} className="text-white order-2 sm:order-1">Cancel</Button>
                <Button 
                  onClick={handleSaveUploads} 
                  disabled={pendingUploads.length === 0 || pendingUploads.every(u => u.isTooLarge)}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[150px] order-1 sm:order-2 font-bold"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Finalize {pendingUploads.filter(u => !u.isTooLarge).length} Assets
                </Button>
              </div>
            </div>
          </div>
        )}

        {isMediaLoading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : !albumMedia || albumMedia.length === 0 ? (
          <div 
            className={cn(
              "min-h-[40vh] flex flex-col items-center justify-center border-2 border-dashed rounded-3xl p-6 md:p-12 text-center group cursor-pointer transition-all",
              isDragging ? "border-primary bg-primary/5" : "border-white/10 hover:border-primary/30"
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/5 flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform">
              <FileUp className="w-6 h-6 md:w-8 md:h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg md:text-xl font-bold mb-2 text-white">Empty Vault Album</h3>
            <p className="text-sm text-muted-foreground max-w-sm">Tap or drop outfit assets here to begin AI analysis.</p>
          </div>
        ) : filteredMedia && filteredMedia.length === 0 ? (
          <div className="h-[40vh] flex flex-col items-center justify-center text-center">
            <SearchX className="w-12 h-12 text-white/10 mb-4" />
            <p className="text-muted-foreground mb-4">No assets matching "{searchQuery}"</p>
            <Button 
              variant="link"
              onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.delete('q');
                router.replace(`${window.location.pathname}?${params.toString()}`);
              }}
              className="text-primary font-bold uppercase tracking-widest text-xs"
            >
              Clear Filter
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-6">
            {filteredMedia?.map((item, index) => (
              <MediaCard 
                key={item.id} 
                media={item} 
                artistId={artistId!}
                isCover={albumData.coverMediaId === item.id}
                index={index}
                onView={setViewerIndex}
              />
            ))}
          </div>
        )}

        <MediaViewer 
          isOpen={viewerIndex !== null}
          onClose={() => setViewerIndex(null)}
          mediaList={filteredMedia || []}
          currentIndex={viewerIndex || 0}
          onIndexChange={setViewerIndex}
        />

        {albumData && artistId && (
          <RenameAlbumDialog 
            open={showRenameDialog} 
            onOpenChange={setShowRenameDialog} 
            album={{
              id: id as string,
              name: albumData.name,
              artistId: artistId
            }} 
          />
        )}
      </div>
    </DashboardLayout>
  );
}
