"use client";

import { useState, useMemo } from 'react';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { ArtistCard } from '@/components/vault/ArtistCard';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Plus, Loader2, LayoutGrid, Images, ChevronRight, Calendar, AlertCircle } from 'lucide-react';
import { AddArtistDialog } from '@/components/vault/AddArtistDialog';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, collectionGroup, query, orderBy } from 'firebase/firestore';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default function Dashboard() {
  const db = useFirestore();
  const { user } = useUser();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';
  const [viewMode, setViewMode] = useState<'artists' | 'gallery'>('artists');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  
  // Artist View Data
  const artistsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, 'artists'), orderBy('createdAt', 'desc'));
  }, [db, user]);

  const { data: artists, isLoading: isArtistsLoading, error: artistsError } = useCollection(artistsQuery);

  // Gallery View Data
  const allMediaQuery = useMemoFirebase(() => {
    if (!db || !user || viewMode !== 'gallery') return null;
    return query(collectionGroup(db, 'media'), orderBy('createdAt', 'desc'));
  }, [db, user, viewMode]);

  const allAlbumsQuery = useMemoFirebase(() => {
    if (!db || !user || viewMode !== 'gallery') return null;
    return query(collectionGroup(db, 'albums'), orderBy('createdAt', 'desc'));
  }, [db, user, viewMode]);

  const { data: allMedia, isLoading: isMediaLoading, error: mediaError } = useCollection(allMediaQuery);
  const { data: allAlbums, isLoading: isAlbumsLoading, error: albumsError } = useCollection(allAlbumsQuery);

  const isQuotaExceeded = 
    (artistsError as any)?.code === 'resource-exhausted' || 
    (mediaError as any)?.code === 'resource-exhausted' || 
    (albumsError as any)?.code === 'resource-exhausted';

  // Filtering and Grouping
  const filteredArtists = artists?.filter(artist => 
    artist.name.toLowerCase().includes(searchQuery)
  );

  const galleryData = useMemo(() => {
    if (!allMedia || !allAlbums) return [];
    
    // Create a map for quick album lookup
    const albumMap = new Map(allAlbums.map(a => [a.id, a]));
    
    // Group media by albumId
    const groups: Record<string, any[]> = {};
    allMedia.forEach(item => {
      if (!groups[item.albumId]) groups[item.albumId] = [];
      groups[item.albumId].push(item);
    });

    // Sort groups by album creation date (allAlbums is already sorted desc)
    return allAlbums
      .map(album => ({
        album,
        media: groups[album.id] || []
      }))
      .filter(group => {
        if (searchQuery) {
          return group.album.name.toLowerCase().includes(searchQuery) || 
                 group.media.some(m => m.filename.toLowerCase().includes(searchQuery));
        }
        return group.media.length > 0;
      });
  }, [allMedia, allAlbums, searchQuery]);

  // Flattened media for the viewer
  const flatGalleryMedia = useMemo(() => {
    return galleryData.flatMap(g => g.media);
  }, [galleryData]);

  const isLoading = viewMode === 'artists' ? isArtistsLoading : (isMediaLoading || isAlbumsLoading);

  return (
    <DashboardLayout>
      <div className="space-y-6 md:space-y-8">
        {isQuotaExceeded && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-white rounded-3xl p-6 mb-8">
            <AlertCircle className="h-5 w-5" />
            <AlertTitle className="text-lg font-bold mb-1">Daily Limit Reached</AlertTitle>
            <AlertDescription className="text-white/70">
              The daily free tier limit for Firestore has been reached. Some assets may not appear until the quota resets.
            </AlertDescription>
          </Alert>
        )}

        {/* Mode Toggle Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-headline font-bold text-white tracking-tight">
              {viewMode === 'artists' ? 'Artist Registry' : 'Unified Gallery'}
            </h2>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
              {viewMode === 'artists' ? `${artists?.length || 0} Entities` : `${allMedia?.length || 0} Total Assets`}
            </p>
          </div>
          
          <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('artists')}
              className={cn(
                "h-8 gap-2 px-4 rounded-lg transition-all",
                viewMode === 'artists' ? "bg-primary text-primary-foreground shadow-lg" : "text-white/40 hover:text-white"
              )}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-widest hidden sm:inline">Artists</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('gallery')}
              className={cn(
                "h-8 gap-2 px-4 rounded-lg transition-all",
                viewMode === 'gallery' ? "bg-primary text-primary-foreground shadow-lg" : "text-white/40 hover:text-white"
              )}
            >
              <Images className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-widest hidden sm:inline">Gallery</span>
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="h-[50vh] flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : viewMode === 'artists' ? (
          /* Artist Grid View */
          !artists || artists.length === 0 ? (
            <AddArtistDialog>
              <div 
                className="min-h-[40vh] md:h-[50vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-6 md:p-12 text-center group cursor-pointer hover:border-primary/30 transition-all"
              >
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/5 flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform">
                  <Plus className="w-6 h-6 md:w-8 md:h-8 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <h3 className="text-lg md:text-xl font-bold mb-2 group-hover:text-primary transition-colors">No artists found</h3>
                <p className="text-sm text-muted-foreground max-w-sm">Start by adding your first artist to the vault.</p>
              </div>
            </AddArtistDialog>
          ) : filteredArtists && filteredArtists.length === 0 ? (
            <div className="h-[50vh] flex flex-col items-center justify-center text-center">
              <p className="text-muted-foreground mb-4">No artists matching "{searchQuery}"</p>
              <button 
                onClick={() => window.history.replaceState(null, '', '/dashboard')}
                className="text-primary hover:underline text-sm font-bold uppercase tracking-widest"
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {filteredArtists?.map((artist) => (
                <ArtistCard 
                  key={artist.id} 
                  artist={artist} 
                />
              ))}
            </div>
          )
        ) : (
          /* Unified Gallery Mode */
          <div className="space-y-12">
            {galleryData.length === 0 ? (
              <div className="h-[50vh] flex flex-col items-center justify-center text-center border-2 border-dashed border-white/5 rounded-3xl">
                <Images className="w-12 h-12 text-white/10 mb-4" />
                <p className="text-muted-foreground">No media assets found across your albums.</p>
              </div>
            ) : (
              galleryData.map((group, groupIdx) => {
                // Calculate starting index for this group in the flattened list
                const startIndex = galleryData
                  .slice(0, groupIdx)
                  .reduce((acc, g) => acc + g.media.length, 0);

                return (
                  <section key={group.album.id} className="space-y-4">
                    <div className="flex items-center gap-3 border-b border-white/5 pb-2">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] border-primary/20 text-primary h-5 px-1.5 uppercase font-bold">Album</Badge>
                          <h3 className="text-lg font-bold text-white">{group.album.name}</h3>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-white/30 uppercase tracking-widest font-bold mt-1">
                          <Calendar className="w-3 h-3" />
                          <span>Added {new Date(group.album.createdAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{group.media.length} Assets</span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/10 ml-auto" />
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2 md:gap-4">
                      {group.media.map((item, idx) => (
                        <MediaCard 
                          key={item.id} 
                          media={item} 
                          artistId={""} // Artist context is handled via the viewer indexing
                          index={startIndex + idx}
                          onView={setViewerIndex}
                        />
                      ))}
                    </div>
                  </section>
                );
              })
            )}
          </div>
        )}

        <MediaViewer 
          isOpen={viewerIndex !== null}
          onClose={() => setViewerIndex(null)}
          mediaList={flatGalleryMedia}
          currentIndex={viewerIndex || 0}
          onIndexChange={setViewerIndex}
        />
      </div>
    </DashboardLayout>
  );
}
