
"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { AlbumCard } from '@/components/vault/AlbumCard';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft, Loader2, SearchX, LayoutGrid, Square, Images, ChevronRight, Calendar } from 'lucide-react';
import { AddAlbumDialog } from '@/components/vault/AddAlbumDialog';
import { useDoc, useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection, query, orderBy, collectionGroup } from 'firebase/firestore';
import { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export default function ArtistDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const db = useFirestore();
  const { user } = useUser();
  
  const [viewMode, setViewMode] = useState<'albums' | 'gallery'>('albums');
  const [isMinimalist, setIsMinimalist] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';

  const artistRef = useMemoFirebase(() => {
    if (!db || !id) return null;
    return doc(db, 'artists', id as string);
  }, [db, id]);

  const albumsQuery = useMemoFirebase(() => {
    if (!db || !id) return null;
    return query(collection(db, 'artists', id as string, 'albums'), orderBy('createdAt', 'desc'));
  }, [db, id]);

  const { data: artist, isLoading: isArtistLoading } = useDoc(artistRef);
  const { data: albums, isLoading: isAlbumsLoading } = useCollection(albumsQuery);

  // Gallery View Data for this specific Artist
  const allMediaQuery = useMemoFirebase(() => {
    if (!db || !user || viewMode !== 'gallery') return null;
    return query(collectionGroup(db, 'media'), orderBy('createdAt', 'desc'));
  }, [db, user, viewMode]);

  const { data: allMedia, isLoading: isMediaLoading } = useCollection(allMediaQuery);

  const filteredAlbums = albums?.filter(album => 
    album.name.toLowerCase().includes(searchQuery)
  );

  // Filter and group gallery media specifically for this artist's albums
  const galleryData = useMemo(() => {
    if (!allMedia || !albums || viewMode !== 'gallery') return [];
    
    const artistAlbumIds = new Set(albums.map(a => a.id));
    const albumMap = new Map(albums.map(a => [a.id, a]));
    
    const groups: Record<string, any[]> = {};
    allMedia.forEach(item => {
      if (artistAlbumIds.has(item.albumId)) {
        if (!groups[item.albumId]) groups[item.albumId] = [];
        groups[item.albumId].push(item);
      }
    });

    return albums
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
  }, [allMedia, albums, viewMode, searchQuery]);

  const flatGalleryMedia = useMemo(() => {
    return galleryData.flatMap(g => g.media);
  }, [galleryData]);

  const isLoading = isArtistLoading || (viewMode === 'albums' ? isAlbumsLoading : isMediaLoading);

  if (isArtistLoading) {
    return (
      <DashboardLayout>
        <div className="h-[50vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!artist) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center text-white">Artist not found.</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => router.back()}
              className="w-10 h-10 p-0 rounded-full hover:bg-white/5 shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className={cn("transition-opacity duration-300", isMinimalist ? "opacity-40" : "opacity-100")}>
              <h1 className="text-3xl md:text-5xl font-headline font-bold text-white tracking-tight">{artist.name}</h1>
              <p className="text-muted-foreground text-sm uppercase tracking-widest font-bold mt-1">
                {viewMode === 'albums' ? `${albums?.length || 0} Albums` : `${flatGalleryMedia.length} Assets`}
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode('albums')}
                className={cn(
                  "h-8 gap-2 px-4 rounded-lg transition-all",
                  viewMode === 'albums' ? "bg-primary text-primary-foreground shadow-lg" : "text-white/40 hover:text-white"
                )}
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest hidden sm:inline">Albums</span>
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

            {/* Visual Toggles */}
            {viewMode === 'albums' && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsMinimalist(!isMinimalist)}
                  className={cn(
                    "w-10 h-10 rounded-full transition-all border border-transparent",
                    isMinimalist ? "text-primary bg-primary/10 border-primary/20" : "text-white/40 hover:text-white"
                  )}
                  title={isMinimalist ? "Standard View" : "Minimalist Mode"}
                >
                  {isMinimalist ? <Square className="w-5 h-5" /> : <LayoutGrid className="w-5 h-5" />}
                </Button>
                
                <AddAlbumDialog artistId={artist.id} artistName={artist.name}>
                  <Button 
                    className="bg-secondary hover:bg-secondary/90 text-secondary-foreground font-semibold gap-2 h-10 px-6 rounded-xl"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline">Add Album</span>
                  </Button>
                </AddAlbumDialog>
              </>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : viewMode === 'albums' ? (
          /* Album Grid View */
          !albums || albums.length === 0 ? (
            <div className="h-[40vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center">
              <h3 className="text-xl font-bold mb-2 text-white">Empty Gallery</h3>
              <p className="text-muted-foreground mb-8">This artist doesn&apos;t have any albums yet.</p>
              <AddAlbumDialog artistId={artist.id} artistName={artist.name}>
                <Button variant="outline">Create First Album</Button>
              </AddAlbumDialog>
            </div>
          ) : filteredAlbums && filteredAlbums.length === 0 ? (
            <div className="h-[40vh] flex flex-col items-center justify-center text-center">
              <SearchX className="w-12 h-12 text-white/10 mb-4" />
              <p className="text-muted-foreground mb-4">No albums matching "{searchQuery}"</p>
              <Button 
                variant="link"
                onClick={() => {
                  const params = new URLSearchParams(searchParams);
                  params.delete('q');
                  router.replace(`${window.location.pathname}?${params.toString()}`);
                }}
                className="text-primary font-bold uppercase tracking-widest text-xs"
              >
                Clear Filter
              </Button>
            </div>
          ) : (
            <div 
              className={cn(
                "grid transition-all duration-500",
                isMinimalist 
                  ? "grid-cols-2 lg:grid-cols-6 gap-1" 
                  : "grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-2 md:gap-4"
              )}
            >
              {filteredAlbums?.map((album) => (
                <AlbumCard 
                  key={album.id} 
                  album={album} 
                  minimalist={isMinimalist}
                />
              ))}
            </div>
          )
        ) : (
          /* Artist Gallery View */
          <div className="space-y-12">
            {galleryData.length === 0 ? (
              <div className="h-[40vh] flex flex-col items-center justify-center text-center border-2 border-dashed border-white/5 rounded-3xl">
                <Images className="w-12 h-12 text-white/10 mb-4" />
                <p className="text-muted-foreground">No media assets found in this artist&apos;s albums.</p>
              </div>
            ) : (
              galleryData.map((group, groupIdx) => {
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
                          <span>{new Date(group.album.createdAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{group.media.length} Assets</span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/10 ml-auto" />
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-1 md:gap-2">
                      {group.media.map((item, idx) => (
                        <MediaCard 
                          key={item.id} 
                          media={item} 
                          artistId={artist.id}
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
