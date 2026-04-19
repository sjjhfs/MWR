
"use client";

import { useState, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { UploadMediaDialog } from '@/components/vault/UploadMediaDialog';
import { Button } from '@/components/ui/button';
import { 
  ArrowLeft, 
  Loader2, 
  Plus, 
  Images, 
  SearchX,
  Calendar,
  Info
} from 'lucide-react';
import { useDoc, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, collection, query, orderBy } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';

export default function AlbumDetailPage() {
  const { id: albumId } = useParams();
  const searchParams = useSearchParams();
  const artistId = searchParams.get('artistId');
  const router = useRouter();
  const db = useFirestore();

  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  // 1. Fetch Album Metadata
  const albumRef = useMemoFirebase(() => {
    if (!db || !artistId || !albumId) return null;
    return doc(db, 'artists', artistId as string, 'albums', albumId as string);
  }, [db, artistId, albumId]);

  const { data: album, isLoading: isAlbumLoading } = useDoc(albumRef);

  // 2. Fetch Media Items
  const mediaQuery = useMemoFirebase(() => {
    if (!db || !artistId || !albumId) return null;
    return query(
      collection(db, 'artists', artistId as string, 'albums', albumId as string, 'media'),
      orderBy('createdAt', 'desc')
    );
  }, [db, artistId, albumId]);

  const { data: media, isLoading: isMediaLoading } = useCollection(mediaQuery);

  if (isAlbumLoading) {
    return (
      <DashboardLayout>
        <div className="h-[50vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!album || !artistId) {
    return (
      <DashboardLayout>
        <div className="h-[50vh] flex flex-col items-center justify-center text-center p-8">
          <Info className="w-12 h-12 text-white/10 mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Album Not Found</h2>
          <p className="text-muted-foreground mb-6">The requested archive segment could not be located.</p>
          <Button variant="outline" onClick={() => router.back()}>Go Back</Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => router.push(`/dashboard/artists/${artistId}`)}
              className="w-10 h-10 p-0 rounded-full hover:bg-white/5 shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="border-secondary/20 text-secondary text-[10px] uppercase font-bold tracking-widest px-1.5 h-5">
                  Album Segment
                </Badge>
                <span className="text-[10px] text-white/20 font-bold uppercase tracking-widest flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(album.createdAt).toLocaleDateString()}
                </span>
              </div>
              <h1 className="text-3xl md:text-5xl font-headline font-bold text-white tracking-tight">
                {album.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <UploadMediaDialog 
              artistId={artistId as string} 
              albumId={albumId as string}
              albumName={album.name}
            >
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold h-12 px-8 rounded-xl gap-2 shadow-lg shadow-primary/20">
                <Plus className="w-5 h-5" />
                Upload Media
              </Button>
            </UploadMediaDialog>
          </div>
        </header>

        {isMediaLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="aspect-square bg-white/5 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : !media || media.length === 0 ? (
          <div className="min-h-[40vh] border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center p-12 text-center group transition-colors hover:border-white/10">
            <Images className="w-16 h-16 text-white/5 mb-6 group-hover:text-primary/20 transition-colors" />
            <h3 className="text-xl font-bold text-white mb-2">Empty Album</h3>
            <p className="text-muted-foreground mb-8 max-w-xs">No media files have been archived in this album yet.</p>
            <UploadMediaDialog 
              artistId={artistId as string} 
              albumId={albumId as string}
              albumName={album.name}
            >
              <Button variant="outline" className="h-12 px-8 rounded-xl font-bold border-white/10 hover:bg-white/5">
                Archiving First Asset
              </Button>
            </UploadMediaDialog>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 md:gap-4">
            {media.map((item, index) => (
              <MediaCard 
                key={item.id}
                media={item}
                artistId={artistId as string}
                index={index}
                isCover={album.coverMediaId === item.id}
                onView={(idx) => setViewerIndex(idx)}
              />
            ))}
          </div>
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
    </DashboardLayout>
  );
}
