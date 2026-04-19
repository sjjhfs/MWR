
"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Upload, FileUp, Sparkles, X, Check, Loader2, HardDrive, AlertCircle } from 'lucide-react';
import { useState, useRef, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { useCollection, useFirestore, useMemoFirebase, useDoc, useUser, useStorage } from '@/firebase';
import { doc, collection, increment } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { RenameAlbumDialog } from '@/components/vault/RenameAlbumDialog';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';

interface PendingUpload {
  file: File;
  preview: string;
  manualName: string;
  status: 'pending' | 'uploading' | 'complete' | 'error';
  progress: number;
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
    
    const processedFiles: PendingUpload[] = files.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      manualName: file.name.toLowerCase().replace(/[^a-z0-9.]/g, '_'),
      status: 'pending',
      progress: 0
    }));

    setPendingUploads(prev => [...prev, ...processedFiles]);
  }, []);

  const handleSaveUploads = async () => {
    if (!db || !storage || !artistId || !id) {
      toast({ variant: "destructive", title: "Configuration Error", description: "Vault services are not ready." });
      return;
    }

    let completedInBatch = 0;

    for (let i = 0; i < pendingUploads.length; i++) {
      const item = pendingUploads[i];
      if (item.status === 'complete' || item.status === 'uploading') continue;
      
      try {
        setPendingUploads(prev => prev.map((p, idx) => idx === i ? { ...p, status: 'uploading', progress: 0 } : p));

        // 1. Prepare Storage Reference
        const timestamp = Date.now();
        const safeName = item.manualName.replace(/[^a-z0-9.]/g, '_');
        const storagePath = `artists/${artistId}/albums/${id}/${timestamp}_${safeName}`;
        const storageRef = ref(storage, storagePath);
        
        // 2. Start Resumable Upload
        const uploadTask = uploadBytesResumable(storageRef, item.file);

        // Track progress using state_changed
        uploadTask.on('state_changed', 
          (snapshot) => {
            const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
            setPendingUploads(prev => prev.map((p, idx) => idx === i ? { ...p, progress } : p));
          }
        );

        // Await the task itself for reliable completion detection
        const snapshot = await uploadTask;
        const downloadUrl = await getDownloadURL(snapshot.ref);

        // 3. Create Firestore Record
        const mediaId = Math.random().toString(36).substr(2, 9);
        const mediaCol = collection(db, 'artists', artistId, 'albums', id as string, 'media');
        
        const mediaData = {
          id: mediaId,
          artistId: artistId,
          albumId: id,
          originalFilename: item.file.name,
          filename: item.manualName,
          mediaType: item.file.type.startsWith('video/') ? 'video' : 'image',
          url: downloadUrl,
          thumbnailUrl: downloadUrl, 
          fileSize: item.file.size,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        addDocumentNonBlocking(mediaCol, mediaData);

        // Update album cover if it's the first image ever in this album
        if (!albumData?.coverUrl && completedInBatch === 0 && (albumMedia?.length || 0) === 0) {
          updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', id as string), {
            coverMediaId: mediaId,
            coverUrl: downloadUrl,
            updatedAt: new Date().toISOString()
          });
        }

        setPendingUploads(prev => prev.map((p, idx) => idx === i ? { ...p, status: 'complete', progress: 100 } : p));
        completedInBatch++;
      } catch (error: any) {
        console.error("Cloud Upload Error:", error);
        setPendingUploads(prev => prev.map((p, idx) => idx === i ? { 
          ...p, 
          status: 'error', 
          errorMessage: error.code || error.message 
        } : p));
      }
    }

    if (completedInBatch > 0) {
      updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', id as string), {
        mediaCount: increment(completedInBatch),
        updatedAt: new Date().toISOString()
      });
      toast({ title: "Sync Complete", description: `Archived ${completedInBatch} items to the vault.` });
    }

    // Check if everything is finished or stalled on error
    const anyStillUploading = pendingUploads.some(p => p.status === 'uploading');
    if (!anyStillUploading) {
      const allDone = pendingUploads.every(p => p.status === 'complete');
      if (allDone) {
        setTimeout(() => {
          setIsUploading(false);
          setPendingUploads([]);
        }, 1500);
      }
    }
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
                  <h3 className="text-xl font-bold text-white">Cloud Asset Sync</h3>
                  <p className="text-xs text-muted-foreground">High-resolution storage mode is active. Firestore 1MB limit bypassed.</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setPendingUploads([]); setIsUploading(false); }}>
                  <X className="w-5 h-5 text-white" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex gap-4 items-start mb-6">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <HardDrive className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-primary uppercase tracking-wider">Cloud Storage Registry</h4>
                    <p className="text-xs text-white/60 leading-relaxed">
                      Syncing directly to <strong>Firebase Storage</strong>. If uploads fail, check your project rules or internet connection.
                    </p>
                  </div>
                </div>
                
                {pendingUploads.map((item, idx) => (
                  <div key={idx} className={cn(
                    "flex gap-4 p-4 rounded-2xl border transition-all",
                    item.status === 'error' ? "bg-destructive/5 border-destructive/20" : "bg-white/5 border-white/5"
                  )}>
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-black border border-white/10">
                      <img src={item.preview} className="object-cover w-full h-full" alt="preview" />
                      {item.status === 'uploading' && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 text-primary animate-spin" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">
                          {item.file.type.startsWith('video/') ? 'Video' : 'Image'} • {(item.file.size / (1024 * 1024)).toFixed(2)}MB
                        </span>
                        {item.status === 'complete' && <Check className="w-4 h-4 text-green-500" />}
                        {item.status === 'error' && (
                          <div className="flex items-center gap-1 text-destructive text-[10px] font-bold uppercase">
                            <AlertCircle className="w-3 h-3" />
                            {item.errorMessage || 'Failed'}
                          </div>
                        )}
                      </div>
                      <Input 
                        value={item.manualName} 
                        onChange={(e) => setPendingUploads(prev => prev.map((p, i) => i === idx ? { ...p, manualName: e.target.value } : p))} 
                        className="bg-black/40 border-white/10 text-white font-mono text-sm" 
                        disabled={item.status === 'uploading' || item.status === 'complete'}
                      />
                      {(item.status === 'uploading' || item.status === 'complete') && (
                        <div className="space-y-1">
                          <Progress value={item.progress} className="h-1 bg-white/5" />
                          <p className="text-[9px] text-primary/60 font-mono text-right">{Math.round(item.progress)}%</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-6 border-t border-white/5 flex justify-end gap-3 bg-black/20">
                <Button variant="ghost" onClick={() => { setPendingUploads([]); setIsUploading(false); }}>Discard All</Button>
                <Button 
                  onClick={handleSaveUploads} 
                  disabled={pendingUploads.length === 0 || pendingUploads.some(p => p.status === 'uploading')} 
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8"
                >
                  <Upload className="w-4 h-4 mr-2" /> 
                  {pendingUploads.some(p => p.status === 'error') ? 'Retry Failed' : 'Start Sync'}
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
            <p className="text-xs text-muted-foreground max-w-xs">Upload assets directly to the cloud for high-resolution storage.</p>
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
