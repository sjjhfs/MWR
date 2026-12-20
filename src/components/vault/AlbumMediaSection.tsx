"use client";

import { useMemoFirebase, useCollection, useFirestore, useUser } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { MediaCard } from './MediaCard';
import { Badge } from '@/components/ui/badge';
import { Calendar, ChevronRight, Loader2 } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface AlbumMediaSectionProps {
  artistId: string;
  album: any;
  onMediaLoaded: (albumId: string, media: any[]) => void;
  onViewMedia: (mediaId: string) => void;
}

export function AlbumMediaSection({ artistId, album, onMediaLoaded, onViewMedia }: AlbumMediaSectionProps) {
  const db = useFirestore();
  const { user } = useUser();
  const lastLoadedCount = useRef<number>(0);

  const mediaQuery = useMemoFirebase(() => {
    if (!db || !artistId || !album.id || !user) return null;
    return query(
      collection(db, 'artists', artistId, 'albums', album.id, 'media'),
      orderBy('createdAt', 'desc')
    );
  }, [db, artistId, album.id, user]);

  const { data: media, isLoading } = useCollection(mediaQuery);

  useEffect(() => {
    if (media && media.length !== lastLoadedCount.current) {
      onMediaLoaded(album.id, media);
      lastLoadedCount.current = media.length;
    }
  }, [media, album.id, onMediaLoaded]);

  if (isLoading && !media) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-white/5 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="aspect-[3/4] bg-white/5 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!media || media.length === 0) return null;

  // Use the persistent mediaCount field for display, falling back to 0
  const displayCount = album.mediaCount ?? 0;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3 border-b border-white/5 pb-2">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] border-primary/20 text-primary h-5 px-1.5 uppercase font-bold">Album</Badge>
            <h3 className="text-lg font-bold text-white">{album.name}</h3>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-white/30 uppercase tracking-widest font-bold mt-1">
            <Calendar className="w-3 h-3" />
            <span>{new Date(album.createdAt).toLocaleDateString()}</span>
            <span>•</span>
            <span>{displayCount} {displayCount === 1 ? 'Asset' : 'Assets'}</span>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-white/10 ml-auto" />
      </div>
      
      <div dir="rtl" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {media.map((item) => (
          <MediaCard 
            key={item.id} 
            media={item} 
            artistId={artistId}
            index={0} // Index handled by parent viewer lookup
            onView={() => onViewMedia(item.id)}
          />
        ))}
      </div>
    </section>
  );
}
