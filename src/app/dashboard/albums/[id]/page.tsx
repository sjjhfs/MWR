
"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Upload, FileUp, Sparkles, X, Check, Loader2, HardDrive, AlertCircle } from 'lucide-react';
import { useState, useRef, useCallback } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useDoc, useUser } from '@/firebase';
import { doc, collection, increment } from 'firebase/firestore';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { RenameAlbumDialog } from '@/components/vault/RenameAlbumDialog';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

interface ActiveUpload {
  id: string;
  name: string;
  progress: number;
  status: 'processing' | 'uploading' | 'complete' | 'error';
  errorMessage?: string;
}

const MAX_FIRESTORE_DOCUMENT_SIZE = 1048576; // 1MB
const SAFE_BASE64_SIZE = 750000; // ~750KB limit for the string to allow for metadata overhead

export default function AlbumDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const artistId = searchParams.get('artistId');
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';

  const [activeUploads, setActiveUploads] = useState<ActiveUpload[]>([]);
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

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Aggressive downscaling if image is huge
          const MAX_DIM = 1600;
          if (width > height) {
            if (width > MAX_DIM) {
              height *= MAX_DIM / width;
              width = MAX_DIM;
            }
          } else {
            if (height > MAX_DIM) {
              width *= MAX_DIM / height;
              height = MAX_DIM;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          // Iterate quality to fit under the limit
          let quality = 0.8;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          
          while (dataUrl.length > SAFE_BASE64_SIZE && quality > 0.1) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }

          if (dataUrl.length > MAX_FIRESTORE_DOCUMENT_SIZE) {
            reject(new Error("Image remains too large even after maximum compression."));
          } else {
            resolve(dataUrl);
          }
        };
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const performUpload = useCallback(async (file: File) => {
    if (!db || !artistId || !id) return;

    const uploadId = Math.random().toString(36).substr(2, 9);
    setActiveUploads(prev => [...prev, { id: uploadId, name: file.name, progress: 10, status: 'processing' }]);

    try {
      let finalDataUri = '';
      
      if (file.type.startsWith('image/')) {
        finalDataUri = await compressImage(file);
      } else if (file.type.startsWith('video/')) {
        // Videos are harder to store in Firestore Base64, we alert but try to read as small data uri if possible
        if (file.size > 800000) {
          throw new Error("Video file exceeds 1MB Firestore limit. Archive requires smaller clips.");
        }
        finalDataUri = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
        });
      } else {
        throw new Error("Unsupported file type.");
      }

      setActiveUploads(prev => prev.map(u => u.id === uploadId ? { ...u, progress: 50, status: 'uploading' } : u));

      const mediaId = Math.random().toString(36).substr(2, 9);
      const mediaCol = collection(db, 'artists', artistId, 'albums', id as string, 'media');
      
      const mediaData = {
        id: mediaId,
        artistId: artistId,
        albumId: id,
        originalFilename: file.name,
        filename: file.name,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        url: finalDataUri,
        thumbnailUrl: finalDataUri, 
        fileSize: finalDataUri.length,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      addDocumentNonBlocking(mediaCol, mediaData);

      // Update album cover if it's the first image
      if (!albumData?.coverUrl && (albumMedia?.length || 0) === 0) {
        updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', id as string), {
          coverMediaId: mediaId,
          coverUrl: finalDataUri,
          updatedAt: new Date().toISOString()
        });
      }

      // Update count
      updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', id as string), {
        mediaCount: increment(1),
        updatedAt: new Date().toISOString()
      });

      setActiveUploads(prev => prev.map(u => u.id === uploadId ? { ...u, status: 'complete', progress: 100 } : u));
      
      setTimeout(() => {
        setActiveUploads(prev => prev.filter(u => u.id !== uploadId));
      }, 3000);

    } catch (error: any) {
      console.error("Local Archive Error:", error);
      setActiveUploads(prev => prev.map(u => u.id === uploadId ? { 
        ...u, 
        status: 'error', 
        errorMessage: error.message || "Compression failed" 
      } : u));
      
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: error.message || "File could not be archived."
      });
    }
  }, [db, artistId, id, albumData, albumMedia, toast]);

  const handleFiles = useCallback((files: File[]) => {
    if (files.length === 0) return;
    files.forEach(file => performUpload(file));
  }, [performUpload]);

  const [isDragging, setIsDragging] = useState(false);

  return (
    <DashboardLayout>
      <div 
        className="relative min-h-[calc(100vh-12rem)] space-y-8"
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFiles(Array.from(e.dataTransfer.files)); }}
      >
        {isDragging && (
          <div className="fixed inset-0 z-[60] bg-primary/10 backdrop-blur-sm border-4 border-dashed border-primary m-4 rounded-3xl flex items-center justify-center pointer-events-none">
            <div className="bg-black/80 p-8 rounded-full shadow-2xl flex flex-col items-center gap-4">
              <Upload className="w-12 h-12 text-primary animate-bounce" />
              <p className="text-xl font-bold text-white uppercase tracking-widest">Release to Archive</p>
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
              Archive Assets
            </Button>
            <input type="file" multiple className="hidden" ref={fileInputRef} onChange={(e) => handleFiles(Array.from(e.target.files || []))} accept="image/*,video/*" />
          </div>
        </div>

        {activeUploads.length > 0 && (
          <div className="fixed bottom-8 right-8 z-50 w-full max-w-sm space-y-3">
            {activeUploads.map((upload) => (
              <div key={upload.id} className={cn(
                "bg-mwr-card border border-white/10 rounded-2xl p-4 shadow-2xl animate-in slide-in-from-right-full duration-300",
                upload.status === 'error' && "border-destructive/30"
              )}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-white truncate max-w-[200px]">{upload.name}</span>
                  {(upload.status === 'processing' || upload.status === 'uploading') && <Loader2 className="w-3 h-3 text-primary animate-spin" />}
                  {upload.status === 'complete' && <Check className="w-3 h-3 text-green-500" />}
                  {upload.status === 'error' && <AlertCircle className="w-3 h-3 text-destructive" />}
                </div>
                <div className="flex items-center gap-2">
                  <Progress value={upload.progress} className="h-1 bg-white/5 flex-1" />
                  <span className="text-[10px] text-white/40 font-mono">{Math.round(upload.progress)}%</span>
                </div>
                {upload.status === 'error' && (
                  <p className="text-[10px] text-destructive mt-1 font-medium">{upload.errorMessage}</p>
                )}
                {upload.status === 'processing' && (
                  <p className="text-[10px] text-primary/60 mt-1 font-medium uppercase tracking-widest">Compressing Engine Active</p>
                )}
              </div>
            ))}
          </div>
        )}

        {isMediaLoading ? (
          <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
        ) : !albumMedia || albumMedia.length === 0 ? (
          <div className="min-h-[40vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center hover:border-primary/20 transition-all cursor-pointer" onClick={() => fileInputRef.current?.click()}>
            <FileUp className="w-10 h-10 text-muted-foreground mb-4" />
            <h3 className="text-xl font-bold mb-2 text-white">Empty Archive</h3>
            <p className="text-xs text-muted-foreground max-w-xs">Base64 Direct Archive. Photos are optimized to fit the 1MB vault limit.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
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
