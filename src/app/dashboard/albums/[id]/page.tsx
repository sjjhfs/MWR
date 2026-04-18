
"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Upload, FileUp, Sparkles, X, Check, Loader2, AlertTriangle, Info, HardDrive } from 'lucide-react';
import { useState, useRef, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { useCollection, useFirestore, useMemoFirebase, useDoc, useUser } from '@/firebase';
import { doc, collection, increment } from 'firebase/firestore';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { RenameAlbumDialog } from '@/components/vault/RenameAlbumDialog';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface PendingUpload {
  file: File;
  preview: string;
  thumbnail: string;
  manualName: string;
  status: 'pending' | 'ready';
  isTooLarge: boolean;
  base64Length: number;
}

// 800KB safety limit to account for document metadata and Base64 overhead
const MAX_FIRESTORE_SIZE = 800000; 

/**
 * Compresses an image strictly to fit within Firestore's 1MB document limit.
 */
async function processImageForVault(dataUrl: string, targetWidth?: number, quality = 0.85): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      const MAX_SIDE = 1600; // Slightly reduced for better safety
      if (width > MAX_SIDE || height > MAX_SIDE) {
        if (width > height) {
          height = (MAX_SIDE / width) * height;
          width = MAX_SIDE;
        } else {
          width = (MAX_SIDE / height) * width;
          height = MAX_SIDE;
        }
      }

      if (targetWidth && width > targetWidth) {
        height = (targetWidth / width) * height;
        width = targetWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      
      let result = canvas.toDataURL('image/jpeg', quality);
      
      // Strict recursion to stay under safety limit
      if (result.length > MAX_FIRESTORE_SIZE) {
        if (quality > 0.2) {
          resolve(processImageForVault(dataUrl, width, quality - 0.2));
        } else {
          const nextWidth = Math.floor(width * 0.7);
          resolve(processImageForVault(dataUrl, nextWidth, 0.4));
        }
      } else {
        resolve(result);
      }
    };
  });
}

/**
 * Generates a thumbnail for a video file.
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
      const thumbnail = canvas.toDataURL('image/jpeg', 0.7);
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
      } else if (file.type.startsWith('video/')) {
        thumbnail = await generateVideoThumbnail(file);
        if (file.size > MAX_FIRESTORE_SIZE) isTooLarge = true;
      }

      if (optimizedPreview.length > MAX_FIRESTORE_SIZE && file.type.startsWith('image/')) {
        isTooLarge = true;
      }

      return {
        file,
        preview: optimizedPreview,
        thumbnail: thumbnail || optimizedPreview,
        manualName: file.name.toLowerCase().replace(/\s/g, '_'),
        status: 'ready' as const,
        isTooLarge,
        base64Length: optimizedPreview.length
      };
    }));

    setPendingUploads(processedFiles);
  }, []);

  const handleSaveUploads = () => {
    if (!db || !artistId || !id) return;

    const validUploads = pendingUploads.filter(item => !item.isTooLarge || item.file.type.startsWith('video/'));
    
    if (validUploads.length === 0) {
      toast({ 
        variant: "destructive", 
        title: "Upload Rejected", 
        description: "Files are too large for the current database configuration." 
      });
      return;
    }

    const mediaCol = collection(db, 'artists', artistId, 'albums', id as string, 'media');
    const albumDocRef = doc(db, 'artists', artistId, 'albums', id as string);
    const baseTimestamp = Date.now();

    validUploads.forEach((item, index) => {
      const mediaId = Math.random().toString(36).substr(2, 9);
      const uniqueTimestamp = new Date(baseTimestamp + index).toISOString();
      
      const mediaData = {
        id: mediaId,
        artistId: artistId,
        albumId: id,
        originalFilename: item.file.name,
        filename: item.manualName,
        mediaType: item.file.type.startsWith('video/') ? 'video' : 'image',
        url: item.isTooLarge && item.file.type.startsWith('video/') ? item.thumbnail : item.preview, 
        thumbnailUrl: item.thumbnail,
        fileSize: item.file.size,
        createdAt: uniqueTimestamp,
        updatedAt: uniqueTimestamp,
      };

      addDocumentNonBlocking(mediaCol, mediaData);

      if (index === 0 && (!albumData?.coverUrl)) {
        updateDocumentNonBlocking(albumDocRef, {
          coverMediaId: mediaId,
          coverUrl: item.thumbnail,
          updatedAt: new Date().toISOString()
        });
      }
    });
    
    updateDocumentNonBlocking(albumDocRef, {
      mediaCount: increment(validUploads.length),
      updatedAt: new Date().toISOString()
    });

    toast({ title: "Archiving...", description: `Persisting ${validUploads.length} assets.` });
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
          <div className="fixed inset-0 z-[60] bg-primary/10 backdrop-blur-sm border-4 border-dashed border-primary m-4 rounded-3xl flex items-center justify-center pointer-events-none">
            <div className="bg-black/80 p-8 rounded-full shadow-2xl flex flex-col items-center gap-4">
              <Upload className="w-12 h-12 text-primary animate-bounce" />
              <p className="text-xl font-bold text-white uppercase tracking-widest">Release to Upload</p>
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
                  {albumData?.name || 'Loading Vault...'}
                </h1>
                <Sparkles className="w-4 h-4 text-primary/40 group-hover:text-primary transition-colors" />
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
            <div className="bg-mwr-card border border-white/10 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-black/20">
                <div>
                  <h3 className="text-xl font-bold text-white">Finalize Vault Assets</h3>
                  <p className="text-xs text-muted-foreground">Assets are compressed to fit the 1MB database limit.</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setPendingUploads([]); setIsUploading(false); }}>
                  <X className="w-5 h-5 text-white" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 flex gap-4 items-start mb-6">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                    <HardDrive className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-blue-400 uppercase tracking-wider">Pro Tip: 1GB vs 5TB Storage</h4>
                    <p className="text-xs text-blue-300/70 leading-relaxed">
                      You are currently using <strong>Firestore</strong>, which has a 1GB total free limit and a <strong>1MB per file</strong> limit. 
                      Switch to <strong>Firebase Storage</strong> for 5GB total free space and support for files up to <strong>5TB each</strong> (ideal for 4K video).
                    </p>
                  </div>
                </div>

                {pendingUploads.some(u => u.isTooLarge) && (
                  <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-white rounded-2xl mb-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle className="text-sm font-bold">Size Warning</AlertTitle>
                    <AlertDescription className="text-xs opacity-80">
                      One or more files exceed the 1MB physical limit. These will be skipped or saved as metadata-only to prevent data loss.
                    </AlertDescription>
                  </Alert>
                )}
                
                {pendingUploads.map((item, idx) => (
                  <div key={idx} className={cn(
                    "flex gap-4 p-4 rounded-2xl border transition-all items-center",
                    item.isTooLarge ? "bg-destructive/5 border-destructive/20" : "bg-white/5 border-white/5"
                  )}>
                    <div className="relative w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-black border border-white/10 shadow-lg">
                      <img src={item.thumbnail} className="object-cover w-full h-full" alt="preview" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">
                          {item.file.type.startsWith('video/') ? 'Video' : 'Image'} • {(item.base64Length / 1024).toFixed(0)}KB
                        </span>
                        {item.isTooLarge && (
                          <span className="text-[9px] text-destructive font-bold uppercase flex items-center gap-1 bg-destructive/10 px-2 py-0.5 rounded-full border border-destructive/20">
                            <AlertTriangle className="w-3 h-3" /> Exceeds Limit
                          </span>
                        )}
                      </div>
                      <Input 
                        value={item.manualName} 
                        onChange={(e) => setPendingUploads(prev => prev.map((p, i) => i === idx ? { ...p, manualName: e.target.value.toLowerCase().replace(/\s/g, '_') } : p))} 
                        className="bg-black/40 border-white/10 text-white font-mono text-sm" 
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-6 border-t border-white/5 flex justify-end gap-3 bg-black/20">
                <Button variant="ghost" onClick={() => { setPendingUploads([]); setIsUploading(false); }}>Discard All</Button>
                <Button 
                  onClick={handleSaveUploads} 
                  disabled={pendingUploads.length === 0} 
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8"
                >
                  <Check className="w-4 h-4 mr-2" /> Sync to Vault
                </Button>
              </div>
            </div>
          </div>
        )}

        {isMediaLoading ? (
          <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
        ) : !albumMedia || albumMedia.length === 0 ? (
          <div className="min-h-[40vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center hover:border-primary/20 transition-all cursor-pointer" onClick={() => fileInputRef.current?.click()}>
            <FileUp className="w-10 h-10 text-muted-foreground mb-4" />
            <h3 className="text-xl font-bold mb-2 text-white">Empty Archive</h3>
            <p className="text-xs text-muted-foreground max-w-xs">Start building your collection by uploading assets under 1MB.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredMedia?.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()).map((item, index) => (
              <MediaCard 
                key={item.id} 
                media={item} 
                artistId={artistId!} 
                isCover={albumData?.coverMediaId === item.id} 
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
            album={{ id: id as string, name: albumData.name, artistId: artistId }} 
          />
        )}
      </div>
    </DashboardLayout>
  );
}
