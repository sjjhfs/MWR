
"use client";

import { useParams, useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { MediaCard } from '@/components/vault/MediaCard';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Upload, FileUp, Sparkles, X, Check, Loader2 } from 'lucide-react';
import { useState, useRef } from 'react';
import { suggestImageFilename } from '@/ai/flows/suggest-image-filename-flow';
import { Input } from '@/components/ui/input';
import { useDoc, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';

interface PendingUpload {
  file: File;
  preview: string;
  suggestedName: string;
  manualName: string;
  status: 'pending' | 'analyzing' | 'ready';
}

export default function AlbumDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const db = useFirestore();
  const [isUploading, setIsUploading] = useState(false);
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // We need to find the artistId for this album. 
  // Since our store is gone, we'll need a query if we don't have the parent artist ID in the URL.
  // Assuming hierarchical structure, we can't easily get the artistId without searching if it's not in the URL.
  // Let's assume we find the album by its ID across all artists using a collection group if necessary, 
  // but for now let's query albums subcollections.
  
  const [albumData, setAlbumData] = useState<any>(null);
  const [loadingAlbum, setLoadingAlbum] = useState(true);

  // Real-time media for the specific album
  // We need the full path: /artists/{artistId}/albums/{albumId}/media
  // This requires knowing artistId. Let's fetch the album first.
  
  const [artistId, setArtistId] = useState<string | null>(null);

  useState(() => {
    const fetchAlbumContext = async () => {
      if (!db || !id) return;
      // Collection group query to find the parent artistId
      const albumsQuery = query(collection(db, 'artists'));
      const artistsSnap = await getDocs(albumsQuery);
      for (const artistDoc of artistsSnap.docs) {
        const albumSnap = await getDocs(query(collection(db, 'artists', artistDoc.id, 'albums'), where('id', '==', id)));
        if (!albumSnap.empty) {
          setArtistId(artistDoc.id);
          setAlbumData(albumSnap.docs[0].data());
          break;
        }
      }
      setLoadingAlbum(false);
    };
    fetchAlbumContext();
  });

  const mediaQuery = useMemoFirebase(() => {
    if (!db || !artistId || !id) return null;
    return collection(db, 'artists', artistId, 'albums', id as string, 'media');
  }, [db, artistId, id]);

  const { data: albumMedia, isLoading: isMediaLoading } = useCollection(mediaQuery);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    setIsUploading(true);
    const newPending: PendingUpload[] = files.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      suggestedName: '',
      manualName: file.name,
      status: 'analyzing'
    }));
    
    setPendingUploads(prev => [...prev, ...newPending]);

    for (const item of newPending) {
      if (item.file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUri = reader.result as string;
          try {
            const { suggestedFilename } = await suggestImageFilename({ imageDataUri: dataUri });
            setPendingUploads(prev => prev.map(p => 
              p.file === item.file ? { ...p, suggestedName: suggestedFilename, manualName: suggestedFilename, status: 'ready' } : p
            ));
          } catch (err) {
            setPendingUploads(prev => prev.map(p => 
              p.file === item.file ? { ...p, status: 'ready' } : p
            ));
          }
        };
        reader.readAsDataURL(item.file);
      } else {
        setPendingUploads(prev => prev.map(p => 
          p.file === item.file ? { ...p, status: 'ready' } : p
        ));
      }
    }
  };

  const handleSaveUploads = () => {
    if (!db || !artistId || !id) return;
    const mediaCol = collection(db, 'artists', artistId, 'albums', id as string, 'media');

    pendingUploads.forEach(item => {
      const mediaId = Math.random().toString(36).substr(2, 9);
      addDocumentNonBlocking(mediaCol, {
        id: mediaId,
        albumId: id,
        originalFilename: item.file.name,
        filename: item.manualName,
        mediaType: item.file.type.startsWith('video/') ? 'video' : 'image',
        url: item.preview, // In a real app, this would be a Cloud Storage URL
        thumbnailUrl: item.preview,
        fileSize: item.file.size,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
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
        <div className="p-12 text-center">Album not found.</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            onClick={() => router.back()}
            className="w-10 h-10 p-0 rounded-full hover:bg-white/5"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <span>{albumData.name}</span>
            </div>
            <h1 className="text-4xl font-headline font-bold text-white tracking-tight">{albumData.name}</h1>
          </div>
          <div className="ml-auto">
            <Button 
              onClick={() => fileInputRef.current?.click()}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-2"
            >
              <Upload className="w-4 h-4" />
              Upload Media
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
          <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center p-8">
            <div className="bg-mwr-card border border-white/10 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="p-6 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">AI Review Queue</h3>
                    <p className="text-xs text-muted-foreground">Approve AI suggested filenames before saving.</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setPendingUploads([]); setIsUploading(false); }}>
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {pendingUploads.map((item, idx) => (
                  <div key={idx} className="flex gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 items-center">
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                      <img src={item.preview} className="object-cover w-full h-full" alt="preview" />
                      {item.status === 'analyzing' && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">File Name</span>
                        {item.status === 'ready' && <span className="text-[10px] text-primary flex items-center gap-1 font-bold"><Sparkles className="w-3 h-3" /> AI Suggestion</span>}
                      </div>
                      <Input 
                        value={item.manualName}
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase().replace(/\s/g, '_');
                          setPendingUploads(prev => prev.map((p, i) => i === idx ? { ...p, manualName: val } : p));
                        }}
                        className="bg-black/20 border-white/10"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-6 border-t border-white/5 bg-white/[0.02] flex justify-end gap-3">
                <Button variant="ghost" onClick={() => { setPendingUploads([]); setIsUploading(false); }}>Cancel</Button>
                <Button 
                  onClick={handleSaveUploads} 
                  disabled={pendingUploads.some(i => i.status === 'analyzing')}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[150px]"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Finalize Upload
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
            className="h-[50vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center group cursor-pointer hover:border-primary/30 transition-all"
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <FileUp className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold mb-2">Upload media to this album</h3>
            <p className="text-muted-foreground max-w-sm">Drag files here or click to upload. Supporting multiple images and videos.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {albumMedia.map((item) => (
              <MediaCard 
                key={item.id} 
                media={item} 
                artistId={artistId!}
                isCover={albumData.coverMediaId === item.id}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
