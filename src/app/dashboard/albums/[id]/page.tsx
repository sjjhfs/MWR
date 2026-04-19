
"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Upload, FileUp, Sparkles, X, Check, Loader2, HardDrive, AlertCircle } from 'lucide-react';
import { useState, useRef, useCallback } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useDoc, useUser, useStorage } from '@/firebase';
import { doc, collection, increment } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { RenameAlbumDialog } from '@/components/vault/RenameAlbumDialog';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

interface ActiveUpload {
  id: string;
  name: string;
  progress: number;
  status: 'uploading' | 'complete' | 'error';
  errorMessage?: string;
}

export default function AlbumDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const db = useFirestore();
  const storage = useStorage();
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

  const performUpload = useCallback(async (file: File) => {
    if (!db || !storage || !artistId || !id) return;

    const uploadId = Math.random().toString(36).substr(2, 9);
    setActiveUploads(prev => [...prev, { id: uploadId, name: file.name, progress: 0, status: 'uploading' }]);

    try {
      const timestamp = Date.now();
      const safeName = file.name.toLowerCase().replace(/[^a-z0-9.]/g, '_');
      const storagePath = `artists/${artistId}/albums/${id}/${timestamp}_${safeName}`;
      const storageRef = ref(storage, storagePath);
      
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setActiveUploads(prev => prev.map(u => u.id === uploadId ? { ...u, progress } : u));
        }
      );

      const snapshot = await uploadTask;
      const downloadUrl = await getDownloadURL(snapshot.ref);

      const mediaId = Math.random().toString(36).substr(2, 9);
      const mediaCol = collection(db, 'artists', artistId, 'albums', id as string, 'media');
      
      const mediaData = {
        id: mediaId,
        artistId: artistId,
        albumId: id,
        originalFilename: file.name,
        filename: file.name,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        url: downloadUrl,
        thumbnailUrl: downloadUrl, 
        fileSize: file.size,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      addDocumentNonBlocking(mediaCol, mediaData);

      // Update album cover if it's the first image
      if (!albumData?.coverUrl && (albumMedia?.length || 0) === 0) {
        updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', id as string), {
          coverMediaId: mediaId,
          coverUrl: downloadUrl,
          updatedAt: new Date().toISOString()
        });
      }

      // Update count
      updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', id as string), {
        mediaCount: increment(1),
        updatedAt: new Date().toISOString()
      });

      setActiveUploads(prev => prev.map(u => u.id === uploadId ? { ...u, status: 'complete', progress: 100 } : u));
      
      // Remove from list after a delay
      setTimeout(() => {
        setActiveUploads(prev => prev.filter(u => u.id !== uploadId));
      }, 3000);

    } catch (error: any) {
      console.error("Cloud Upload Error:", error);
      setActiveUploads(prev => prev.map(u => u.id === uploadId ? { 
        ...u, 
        status: 'error', 
        errorMessage: error.code || error.message 
      } : u));
    }
  }, [db, storage, artistId, id, albumData, albumMedia]);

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
                  {upload.status === 'uploading' && <Loader2 className="w-3 h-3 text-primary animate-spin" />}
                  {upload.status === 'complete' && <Check className="w-3 h-3 text-green-500" />}
                  {upload.status === 'error' && <AlertCircle className="w-3 h-3 text-destructive" />}
                </div>
                <Progress value={upload.progress} className="h-1 bg-white/5" />
                {upload.status === 'error' && (
                  <p className="text-[10px] text-destructive mt-1 font-medium">{upload.errorMessage}</p>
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
            <p className="text-xs text-muted-foreground max-w-xs">Drop assets here to upload directly to the cloud.</p>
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
