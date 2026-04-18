"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Upload, FileUp, Sparkles, X, Check, Loader2, HardDrive, CloudUpload } from 'lucide-react';
import { useState, useRef, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { useCollection, useFirestore, useMemoFirebase, useDoc, useUser, useStorage } from '@/firebase';
import { doc, collection, increment } from 'firebase/firestore';
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { RenameAlbumDialog } from '@/components/vault/RenameAlbumDialog';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface PendingUpload {
  file: File;
  preview: string;
  manualName: string;
  status: 'pending' | 'ready' | 'uploading' | 'completed';
  progress: number;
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
  const [isSavingToDb, setIsSavingToDb] = useState(false);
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
    
    const newPending = files.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      manualName: file.name.toLowerCase().replace(/\s/g, '_'),
      status: 'ready' as const,
      progress: 0
    }));

    setPendingUploads(newPending);
  }, []);

  const handleSaveUploads = async () => {
    if (!db || !storage || !artistId || !id || !user) return;
    setIsSavingToDb(true);

    const mediaCol = collection(db, 'artists', artistId, 'albums', id as string, 'media');
    const albumDocRef = doc(db, 'artists', artistId, 'albums', id as string);
    const baseTimestamp = Date.now();

    try {
      for (let i = 0; i < pendingUploads.length; i++) {
        const item = pendingUploads[i];
        setPendingUploads(prev => prev.map((p, idx) => idx === i ? { ...p, status: 'uploading' } : p));

        // 1. Upload to Firebase Storage
        const fileExtension = item.file.name.split('.').pop();
        const storagePath = `artists/${artistId}/albums/${id}/${Math.random().toString(36).substr(2, 9)}.${fileExtension}`;
        const storageRef = ref(storage, storagePath);
        
        const uploadResult = await uploadBytes(storageRef, item.file);
        const downloadUrl = await getDownloadURL(uploadResult.ref);

        // 2. Prepare Firestore Document
        const mediaId = Math.random().toString(36).substr(2, 9);
        const uniqueTimestamp = new Date(baseTimestamp + i).toISOString();
        
        // Note: With 'Resize Images' extension, the thumbnail will eventually be generated at a predictable path.
        // For now, we point both to the original URL.
        const mediaData = {
          id: mediaId,
          artistId: artistId,
          albumId: id,
          originalFilename: item.file.name,
          filename: item.manualName,
          mediaType: item.file.type.startsWith('video/') ? 'video' : 'image',
          url: downloadUrl,
          thumbnailUrl: downloadUrl, // Extension will overwrite this if configured to write to Firestore
          storagePath: storagePath,
          fileSize: item.file.size,
          createdAt: uniqueTimestamp,
          updatedAt: uniqueTimestamp,
        };

        addDocumentNonBlocking(mediaCol, mediaData);

        if (i === 0 && (!albumData?.coverUrl)) {
          updateDocumentNonBlocking(albumDocRef, {
            coverMediaId: mediaId,
            coverUrl: downloadUrl,
            updatedAt: new Date().toISOString()
          });
        }

        setPendingUploads(prev => prev.map((p, idx) => idx === i ? { ...p, status: 'completed', progress: 100 } : p));
      }
      
      updateDocumentNonBlocking(albumDocRef, {
        mediaCount: increment(pendingUploads.length),
        updatedAt: new Date().toISOString()
      });

      toast({ title: "Vault Updated", description: `Successfully archived ${pendingUploads.length} assets to cloud storage.` });
      setPendingUploads([]);
      setIsUploading(false);
    } catch (error: any) {
      console.error("Upload Error:", error);
      toast({ variant: "destructive", title: "Cloud Error", description: error.message || "Failed to upload assets." });
    } finally {
      setIsSavingToDb(false);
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
              <p className="text-xl font-bold text-white uppercase tracking-widest">Release to Cloud</p>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => router.back()} className="w-10 h-10 p-0 rounded-full hover:bg-white/5">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <div className="flex items-center gap-2 text-muted-foreground text-xs font-bold uppercase tracking-widest">
                <span>Vault Collection</span>
              </div>
              <h1 className="text-2xl md:text-4xl font-headline font-bold text-white tracking-tight">
                {albumData?.name || 'Loading Vault...'}
              </h1>
            </div>
          </div>
          <div className="sm:ml-auto">
            <Button onClick={() => fileInputRef.current?.click()} className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2">
              <CloudUpload className="w-4 h-4" />
              Upload to Cloud
            </Button>
            <input type="file" multiple className="hidden" ref={fileInputRef} onChange={(e) => processFiles(Array.from(e.target.files || []))} accept="image/*,video/*" />
          </div>
        </div>

        {isUploading && (
          <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center p-8">
            <div className="bg-mwr-card border border-white/10 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-black/20">
                <div>
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <CloudUpload className="w-5 h-5 text-primary" />
                    Cloud Storage Upload
                  </h3>
                  <p className="text-xs text-muted-foreground">Original quality preserved. Resize extension active.</p>
                </div>
                <Button variant="ghost" size="icon" disabled={isSavingToDb} onClick={() => { setPendingUploads([]); setIsUploading(false); }}>
                  <X className="w-5 h-5 text-white" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-4 flex gap-4 items-start mb-6">
                  <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center flex-shrink-0">
                    <HardDrive className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-green-400 uppercase tracking-wider">Storage Active</h4>
                    <p className="text-xs text-green-300/70 leading-relaxed">
                      Your vault is now using <strong>Firebase Storage</strong>. The 1MB document limit no longer applies to these files. 
                      The <strong>Resize Images</strong> extension will automatically optimize your thumbnails in the background.
                    </p>
                  </div>
                </div>

                {pendingUploads.map((item, idx) => (
                  <div key={idx} className="flex gap-4 p-4 rounded-2xl border bg-white/5 border-white/5 items-center">
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-black border border-white/10 shadow-lg">
                      <img src={item.preview} className="object-cover w-full h-full" alt="preview" />
                      {item.status === 'uploading' && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 text-primary animate-spin" />
                        </div>
                      )}
                      {item.status === 'completed' && (
                        <div className="absolute inset-0 bg-green-500/60 flex items-center justify-center">
                          <Check className="w-8 h-8 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">
                          {item.file.type.startsWith('video/') ? 'Video' : 'Image'} • {(item.file.size / (1024 * 1024)).toFixed(2)}MB
                        </span>
                        {item.status === 'completed' && <span className="text-[9px] text-green-400 font-bold uppercase">Success</span>}
                      </div>
                      <Input 
                        disabled={isSavingToDb}
                        value={item.manualName} 
                        onChange={(e) => setPendingUploads(prev => prev.map((p, i) => i === idx ? { ...p, manualName: e.target.value.toLowerCase().replace(/\s/g, '_') } : p))} 
                        className="bg-black/40 border-white/10 text-white font-mono text-sm" 
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-6 border-t border-white/5 flex justify-end gap-3 bg-black/20">
                <Button variant="ghost" disabled={isSavingToDb} onClick={() => { setPendingUploads([]); setIsUploading(false); }}>Discard</Button>
                <Button 
                  onClick={handleSaveUploads} 
                  disabled={pendingUploads.length === 0 || isSavingToDb} 
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 gap-2"
                >
                  {isSavingToDb ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />}
                  Archive to Cloud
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
            <p className="text-xs text-muted-foreground max-w-xs">Start building your cloud collection. No more file size limits.</p>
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
