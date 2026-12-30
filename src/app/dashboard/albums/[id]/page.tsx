"use client";

import { useState, useRef, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { MasonryGallery } from '@/components/vault/MasonryGallery';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  ArrowLeft, 
  Loader2, 
  Plus, 
  Images, 
  Calendar,
  Upload,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useDoc, useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection, query, orderBy, increment } from 'firebase/firestore';
import { setDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default function AlbumDetailPage() {
  const { id: albumId } = useParams();
  const searchParams = useSearchParams();
  const artistId = searchParams.get('artistId');
  const router = useRouter();
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadState, setUploadState] = useState<{
    isUploading: boolean;
    progress: number;
    total: number;
    current: number;
  }>({
    isUploading: false,
    progress: 0,
    total: 0,
    current: 0
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const albumRef = useMemoFirebase(() => {
    if (!db || !artistId || !albumId || !user) return null;
    return doc(db, 'artists', artistId as string, 'albums', albumId as string);
  }, [db, artistId, albumId, user]);

  const { data: album, isLoading: isAlbumLoading, error: albumError } = useDoc(albumRef);

  const mediaQuery = useMemoFirebase(() => {
    if (!db || !artistId || !albumId || !user) return null;
    return query(
      collection(db, 'artists', artistId as string, 'albums', albumId as string, 'media'),
      orderBy('createdAt', 'desc')
    );
  }, [db, artistId, albumId, user]);

  const { data: media, isLoading: isMediaLoading, error: mediaError } = useCollection(mediaQuery);

  const compressImage = async (file: File): Promise<string> => {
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

          const maxDim = 1600;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = (height / width) * maxDim;
              width = maxDim;
            } else {
              width = (width / height) * maxDim;
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          let quality = 0.7;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          
          while (dataUrl.length > 800000 && quality > 0.1) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }

          resolve(dataUrl);
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  const handleUpload = async (files: FileList) => {
    if (!db || !artistId || !albumId) return;

    const fileList = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (fileList.length === 0) return;

    setUploadState({
      isUploading: true,
      progress: 0,
      total: fileList.length,
      current: 0
    });

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      try {
        const base64 = await compressImage(file);
        const id = Math.random().toString(36).substr(2, 9);
        const mediaRef = doc(db, 'artists', artistId as string, 'albums', albumId as string, 'media', id);
        const albumDocRef = doc(db, 'artists', artistId as string, 'albums', albumId as string);
        const artistDocRef = doc(db, 'artists', artistId as string);

        setDocumentNonBlocking(mediaRef, {
          id,
          artistId,
          albumId,
          originalFilename: file.name,
          filename: file.name,
          url: base64,
          thumbnailUrl: base64,
          mediaType: 'image',
          fileSize: base64.length,
          createdAt: new Date().toISOString()
        }, { merge: true });

        updateDocumentNonBlocking(albumDocRef, {
          mediaCount: increment(1),
          updatedAt: new Date().toISOString()
        });

        updateDocumentNonBlocking(artistDocRef, {
          totalMediaCount: increment(1),
          updatedAt: new Date().toISOString()
        });

        setUploadState(prev => ({
          ...prev,
          current: i + 1,
          progress: Math.round(((i + 1) / fileList.length) * 100)
        }));
      } catch (err) {
        console.error("Upload error:", err);
      }
    }

    setTimeout(() => {
      setUploadState(prev => ({ ...prev, isUploading: false }));
      toast({
        title: "Archive Complete",
        description: `Successfully optimized and synchronized ${fileList.length} assets.`
      });
    }, 1000);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleUpload(e.dataTransfer.files);
    }
  };

  if (isAlbumLoading || (album === null && !albumError)) {
    return (
      <div className="h-[50vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (albumError || !album || !artistId) {
    return (
      <div className="h-[50vh] flex flex-col items-center justify-center text-center p-8">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Album Segment Unavailable</h2>
        <p className="text-muted-foreground mb-6">Access was denied or the archive segment could not be located.</p>
        <div className="flex gap-4">
          <Button variant="outline" onClick={() => router.back()}>Go Back</Button>
          <Button variant="outline" onClick={() => window.location.reload()}><RefreshCw className="w-4 h-4 mr-2" /> Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-[calc(100vh-12rem)] space-y-6 md:space-y-8 relative"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {mediaError && (
         <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-white rounded-2xl mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Archive Sync Failed</AlertTitle>
            <AlertDescription>Failed to load assets for this segment. Please refresh.</AlertDescription>
         </Alert>
      )}

      <input 
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple
        accept="image/*"
        onChange={(e) => e.target.files && handleUpload(e.target.files)}
      />

      {uploadState.isUploading && (
        <div className="fixed bottom-4 md:bottom-8 right-4 md:right-8 z-[100] w-full max-w-[calc(100vw-2rem)] md:max-w-sm px-0 animate-in slide-in-from-bottom-4 fade-in duration-300">
          <div className="bg-mwr-card border border-primary/20 rounded-2xl p-4 shadow-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-primary animate-spin" />
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-white">Archiving Assets</span>
              </div>
              <span className="text-[10px] md:text-xs font-mono font-bold text-primary">{uploadState.progress}%</span>
            </div>
            <Progress value={uploadState.progress} className="h-1.5 md:h-2 bg-white/5" />
            <p className="text-[9px] md:text-[10px] text-white/40 uppercase tracking-tighter">
              Processing {uploadState.current} of {uploadState.total} files...
            </p>
          </div>
        </div>
      )}

      {isDragging && (
        <div className="fixed inset-0 z-[60] bg-primary/10 backdrop-blur-sm border-4 border-dashed border-primary/50 m-4 rounded-2xl md:rounded-3xl pointer-events-none flex flex-col items-center justify-center animate-in fade-in duration-200">
          <div className="bg-mwr-dark p-6 md:p-8 rounded-full border border-primary/20 shadow-2xl scale-110">
            <Upload className="w-12 h-12 md:w-16 md:h-16 text-primary animate-bounce" />
          </div>
          <h2 className="text-2xl md:text-3xl font-headline font-bold text-white mt-8 tracking-tighter">Drop Assets to Archive</h2>
          <p className="text-primary font-bold uppercase tracking-widest text-[10px] md:text-xs mt-2">Release to sync to vault</p>
        </div>
      )}

      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
        <div className="flex items-center gap-3 md:gap-4">
          <Button 
            variant="ghost" 
            onClick={() => router.push(`/dashboard/artists/${artistId}`)}
            className="w-9 h-9 md:w-10 md:h-10 p-0 rounded-full hover:bg-white/5 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5 md:mb-1">
              <Badge variant="outline" className="border-secondary/20 text-secondary text-[9px] md:text-[10px] uppercase font-bold tracking-widest px-1.5 h-5">
                Album Segment
              </Badge>
              <span className="text-[9px] md:text-[10px] text-white/20 font-bold uppercase tracking-widest flex items-center gap-1">
                <Calendar className="w-2.5 h-2.5 md:w-3 md:h-3" />
                {new Date(album.createdAt).toLocaleDateString()}
              </span>
            </div>
            <h1 className="text-2xl md:text-5xl font-headline font-bold text-white tracking-tight truncate">
              {album.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center h-10 px-0 md:hover:px-6 group transition-all duration-500 ease-out bg-secondary/10 backdrop-blur-xl border border-secondary/20 text-secondary hover:bg-secondary/20 rounded-full cursor-pointer overflow-hidden min-w-[40px] md:min-w-[44px] shadow-lg shadow-secondary/10"
          >
            <div className="shrink-0 transition-transform group-hover:scale-110">
              <Plus className="w-4 h-4 md:w-5 md:h-5" />
            </div>
            <span className="max-w-0 md:group-hover:max-w-[160px] opacity-0 md:group-hover:opacity-100 md:group-hover:ml-2 transition-all duration-500 whitespace-nowrap text-[10px] font-bold uppercase tracking-widest hidden md:inline">
              Archive Media
            </span>
            <span className="md:hidden px-3 text-[10px] font-bold uppercase tracking-widest">
              Archive
            </span>
          </div>
        </div>
      </header>

      {isMediaLoading || (media === null && !mediaError) ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-[3/4] bg-white/5 rounded-xl md:rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : mediaError && !media ? (
        <div className="py-20 text-center text-white/10 uppercase tracking-[0.3em] font-bold text-xs md:text-sm">Asset Load Denied</div>
      ) : media.length === 0 ? (
        <div className="min-h-[40vh] border-2 border-dashed border-white/5 rounded-2xl md:rounded-3xl flex flex-col items-center justify-center p-8 md:p-12 text-center group transition-colors hover:border-white/10">
          <Images className="w-12 h-12 md:w-16 md:h-16 text-white/5 mb-4 md:mb-6 group-hover:text-primary/20 transition-colors" />
          <h3 className="text-lg md:text-xl font-bold text-white mb-2">Drag Assets Here</h3>
          <p className="text-xs md:text-sm text-muted-foreground mb-6 md:mb-8 max-w-xs">Drop image files directly onto this page to start archiving into the vault.</p>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Button 
              variant="outline" 
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 md:flex-none h-10 md:h-12 px-6 md:px-8 rounded-xl font-bold border-white/10 hover:bg-white/5 text-xs md:text-sm"
            >
              Manual Select
            </Button>
          </div>
        </div>
      ) : (
        <MasonryGallery 
          media={media} 
          artistId={artistId as string} 
          onView={(id) => {
            const idx = media.findIndex(m => m.id === id);
            if (idx !== -1) setViewerIndex(idx);
          }} 
        />
      )}

      {media && (
        <MediaViewer 
          isOpen={viewerIndex !== null}
          onClose={() => setViewerIndex(null)}
          mediaList={media}
          currentIndex={viewerIndex || 0}
          onIndexChange={setViewerIndex}
        />
      )}
    </div>
  );
}
