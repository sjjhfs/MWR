"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { AlbumCard } from '@/components/vault/AlbumCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  ArrowLeft, 
  Loader2, 
  LayoutGrid, 
  Images, 
  Clock,
  Hash,
  SortAsc,
  CheckCircle2,
  Calendar,
  Heart,
  AlertCircle,
  RefreshCw,
  Folder,
  Files
} from 'lucide-react';
import { AddAlbumDialog } from '@/components/vault/AddAlbumDialog';
import { useDoc, useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection, query, orderBy, where, collectionGroup } from 'firebase/firestore';
import { useState, useMemo, useEffect } from 'react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TooltipProvider } from "@/components/ui/tooltip";
import { MasonryGallery } from '@/components/vault/MasonryGallery';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

type SortMode = 'name' | 'added' | 'quantity' | 'favorite';

export default function ArtistDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const db = useFirestore();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { toast } = useToast();
  
  const viewMode = (searchParams.get('view') as 'albums' | 'gallery') || 'albums';
  const [sortMode, setSortMode] = useState<SortMode>('added');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';

  const toggleViewMode = () => {
    const params = new URLSearchParams(searchParams.toString());
    if (viewMode === 'albums') {
      params.set('view', 'gallery');
    } else {
      params.delete('view');
    }
    router.push(`?${params.toString()}`);
  };

  const handleBack = () => {
    if (viewMode === 'gallery') {
      const params = new URLSearchParams(searchParams.toString());
      params.delete('view');
      router.push(`?${params.toString()}`);
    } else {
      router.push('/dashboard');
    }
  };

  const artistRef = useMemoFirebase(() => {
    if (!db || !id || !user) return null;
    return doc(db, 'artists', id as string);
  }, [db, id, user]);

  const { data: artist, isLoading: isArtistLoading, error: artistError } = useDoc(artistRef);

  const albumsQuery = useMemoFirebase(() => {
    if (!db || !id || isAuthLoading || !user?.uid) return null;
    return query(collection(db, 'artists', id as string, 'albums'), orderBy('createdAt', 'desc'));
  }, [db, id, isAuthLoading, user?.uid]);

  const { data: albums, isLoading: isAlbumsLoading, error: albumsError } = useCollection(albumsQuery);

  const unifiedGalleryQuery = useMemoFirebase(() => {
    if (!db || !id || isAuthLoading || !user?.uid || viewMode !== 'gallery') return null;
    return query(
      collectionGroup(db, 'media'), 
      where('artistId', '==', id as string),
      orderBy('createdAt', 'desc')
    );
  }, [db, id, isAuthLoading, user?.uid, viewMode]);

  const { data: allMedia, isLoading: isGalleryLoading, error: galleryError } = useCollection(unifiedGalleryQuery);

  // Surface synchronization errors as pop-up notifications
  useEffect(() => {
    if (albumsError || galleryError) {
      toast({
        variant: "destructive",
        title: "Sync Error",
        description: galleryError 
          ? "Unified Gallery index is building or inaccessible." 
          : "Failed to synchronize part of the archive hierarchy.",
      });
    }
  }, [albumsError, galleryError, toast]);

  useEffect(() => {
    const lastId = sessionStorage.getItem('vault_scroll_artist_detail_id');
    const lastTop = sessionStorage.getItem('vault_scroll_artist_detail_top');

    if (!lastId || !lastTop) {
      window.scrollTo(0, 0);
    }

    if (!isAlbumsLoading && albums && albums.length > 0 && viewMode === 'albums') {
      if (lastId && lastTop) {
        const timer = setTimeout(() => {
          const element = document.querySelector(`[data-card-id="${lastId}"]`);
          if (element) {
            const rect = element.getBoundingClientRect();
            const currentTop = rect.top;
            const savedTop = parseFloat(lastTop);
            const diff = currentTop - savedTop;
            
            window.scrollTo({
              top: window.scrollY + diff,
              behavior: 'instant'
            });

            sessionStorage.removeItem('vault_scroll_artist_detail_id');
            sessionStorage.removeItem('vault_scroll_artist_detail_top');
          }
        }, 100);
        return () => clearTimeout(timer);
      }
    }
  }, [albums, isAlbumsLoading, viewMode]);

  const sortedAlbums = useMemo(() => {
    if (!albums) return [];
    let result = [...albums].filter(album => 
      album.name.toLowerCase().includes(searchQuery)
    );
    switch (sortMode) {
      case 'name': result.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'quantity': result.sort((a, b) => (Number(b.mediaCount) || 0) - (Number(a.mediaCount) || 0)); break;
      case 'favorite': result.sort((a, b) => (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0)); break;
      case 'added': default: result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); break;
    }
    return result;
  }, [albums, sortMode, searchQuery]);

  const groupedMedia = useMemo(() => {
    if (!allMedia) return null;
    return allMedia.reduce((acc: Record<string, any[]>, item: any) => {
      if (!acc[item.albumId]) acc[item.albumId] = [];
      acc[item.albumId].push(item);
      return acc;
    }, {});
  }, [allMedia]);

  const getSortIcon = () => {
    switch(sortMode) {
      case 'added': return <Clock className="w-4 h-4" />;
      case 'quantity': return <Files className="w-4 h-4" />;
      case 'favorite': return <Heart className="w-4 h-4 text-red-500" />;
      case 'name': default: return <SortAsc className="w-4 h-4" />;
    }
  };

  const getSortLabel = () => {
    switch(sortMode) {
      case 'added': return 'Recent Upload';
      case 'quantity': return 'File Quantity';
      case 'favorite': return 'Favorite';
      case 'name': return 'Alphabetic';
    }
  };

  if (isArtistLoading || (artist === null && !artistError)) {
    return (
      <div className="h-[50vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (artistError || !artist) {
    return (
      <div className="p-12 text-center text-white/40 uppercase tracking-widest font-bold flex flex-col items-center gap-4">
        <AlertCircle className="w-12 h-12 text-destructive" />
        <div>Archive registry not found or access denied.</div>
        <Button variant="outline" onClick={() => window.location.reload()} className="border-white/10 gap-2">
          <RefreshCw className="w-4 h-4" /> Retry
        </Button>
      </div>
    );
  }

  const targetCount = artist.totalMediaCount || 0;
  const currentCount = allMedia?.length || 0;
  const isFullyLoaded = currentCount >= targetCount && !isGalleryLoading;

  return (
    <TooltipProvider>
      <div className="space-y-4 md:space-y-8">
        <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
          <div className="flex items-center gap-3 md:gap-4">
            <Button 
              variant="ghost" 
              onClick={handleBack}
              className="w-9 h-9 md:w-10 md:h-10 p-0 rounded-full hover:bg-white/5 shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-2xl md:text-5xl font-headline font-bold text-white tracking-tight truncate">{artist.name}</h1>
              <div className="flex items-center gap-2 md:gap-3 mt-1">
                {isAlbumsLoading ? (
                  <div className="h-3 w-16 bg-white/5 rounded-full animate-pulse" />
                ) : (
                  <>
                    <div className="flex items-center gap-1.5 text-muted-foreground text-[9px] md:text-[10px] uppercase tracking-widest font-bold">
                      <Folder className="w-2.5 h-2.5 md:w-3 md:h-3" />
                      {albums?.length || 0}
                    </div>
                    <span className="text-white/10">•</span>
                    <div className="flex items-center gap-1.5 text-primary text-[9px] md:text-[10px] uppercase tracking-widest font-bold">
                      <Files className="w-2.5 h-2.5 md:w-3 md:h-3" />
                      {targetCount}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto md:ml-auto">
            {viewMode === 'albums' && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <div className="flex items-center justify-center h-10 px-0 md:hover:px-4 group transition-all duration-500 ease-out bg-white/5 backdrop-blur-xl border border-white/10 md:hover:bg-white/10 text-white/60 md:hover:text-white rounded-full cursor-pointer overflow-hidden min-w-[40px] shadow-lg shadow-white/5">
                    <div className="shrink-0 transition-transform group-hover:scale-110">
                      {getSortIcon()}
                    </div>
                    <span className="max-w-0 md:group-hover:max-w-[140px] opacity-0 md:group-hover:opacity-100 md:group-hover:ml-2 transition-all duration-500 whitespace-nowrap text-[10px] font-bold uppercase tracking-widest hidden md:inline">
                      {getSortLabel()}
                    </span>
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-mwr-card border-white/10 text-white min-w-[180px] p-2">
                  <DropdownMenuItem onClick={() => setSortMode('added')} className="gap-2 py-2.5 rounded-lg cursor-pointer">
                    <Clock className="w-4 h-4 opacity-60" />
                    <span className="text-sm">Recent Upload</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortMode('quantity')} className="gap-2 py-2.5 rounded-lg cursor-pointer">
                    <Files className="w-4 h-4 opacity-60" />
                    <span className="text-sm">File Quantity</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortMode('favorite')} className="gap-2 py-2.5 rounded-lg cursor-pointer">
                    <Heart className="w-4 h-4 opacity-60 text-red-500" />
                    <span className="text-sm">Favorite</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortMode('name')} className="gap-2 py-2.5 rounded-lg cursor-pointer">
                    <SortAsc className="w-4 h-4 opacity-60" />
                    <span className="text-sm">Alphabetic</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <button
              onClick={toggleViewMode}
              className="flex bg-white/5 backdrop-blur-xl p-1 rounded-full border border-white/10 relative h-10 w-[84px] items-center shrink-0 cursor-pointer group/toggle shadow-lg shadow-white/5"
              title={viewMode === 'albums' ? "Switch to Gallery View" : "Switch to Grid View"}
            >
              <div 
                className={cn(
                  "absolute h-8 w-9 bg-primary/10 border border-primary/20 rounded-full transition-all duration-300 ease-out shadow-[0_0_15px_rgba(81,161,242,0.1)]",
                  viewMode === 'albums' ? "translate-x-0" : "translate-x-[40px]"
                )}
              />
              <div
                className={cn(
                  "flex-1 flex items-center justify-center z-10 transition-colors duration-300 h-full",
                  viewMode === 'albums' ? "text-primary" : "text-white/30 group-hover/toggle:text-white/50"
                )}
              >
                <LayoutGrid className="w-4 h-4" />
              </div>
              <div
                className={cn(
                  "flex-1 flex items-center justify-center z-10 transition-colors duration-300 h-full",
                  viewMode === 'gallery' ? "text-primary" : "text-white/30 group-hover/toggle:text-white/50"
                )}
              >
                <Images className="w-4 h-4" />
              </div>
            </button>

            <AddAlbumDialog artistId={artist.id} artistName={artist.name}>
              <Button className="flex-1 md:flex-none bg-secondary/10 backdrop-blur-xl border border-secondary/20 text-secondary hover:bg-secondary/20 font-bold h-10 px-4 md:px-6 rounded-full shadow-lg shadow-secondary/20 text-xs md:text-sm transition-all duration-300">
                <Plus className="w-4 h-4 md:mr-2" />
                <span className="hidden md:inline">New Album</span>
                <span className="md:hidden">New</span>
              </Button>
            </AddAlbumDialog>
          </div>
        </div>

        {viewMode === 'albums' ? (
          isAlbumsLoading || (albums === null && !albumsError) ? (
            <div className="flex justify-center p-12"><Loader2 className="w-6 h-6 text-primary animate-spin" /></div>
          ) : albumsError && !albums ? (
             <div className="py-20 text-center text-white/10 uppercase tracking-[0.3em] font-bold text-xs md:text-sm">Hierarchy Load Error</div>
          ) : sortedAlbums.length === 0 ? (
            <div className="h-[40vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-2xl md:rounded-3xl text-center p-8 md:p-12">
              <p className="text-muted-foreground uppercase tracking-widest font-bold text-[10px] md:text-xs opacity-50">No segments found in this registry.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
              {sortedAlbums.map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
            </div>
          )
        ) : (
          <div className="space-y-8 md:space-y-12">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div className="flex items-center gap-3 md:gap-4">
                <h3 className="text-lg md:text-xl font-bold text-white uppercase tracking-tighter">Archive Gallery</h3>
                {isGalleryLoading || allMedia === null ? (
                  <div className="flex items-center gap-2 text-primary text-[9px] md:text-[10px] font-bold uppercase animate-pulse">
                    <Loader2 className="w-3 h-3 animate-spin" /> {currentCount} / {targetCount}
                  </div>
                ) : isFullyLoaded ? (
                  <div className="flex items-center gap-2 text-green-500 text-[9px] md:text-[10px] font-bold uppercase">
                    <CheckCircle2 className="w-2.5 h-2.5 md:w-3 md:h-3" /> Verified ({currentCount})
                  </div>
                ) : null}
              </div>
            </div>

            {albums && albums.length > 0 && groupedMedia ? (
              <div className="space-y-12 md:space-y-20">
                {albums.map((album) => {
                  const albumMedia = groupedMedia[album.id];
                  if (!albumMedia || albumMedia.length === 0) return null;

                  return (
                    <section key={album.id} className="space-y-4 md:space-y-6">
                      <div className="flex items-center gap-3 md:gap-4 border-l-4 border-primary pl-3 md:pl-4 py-1">
                        <div>
                          <div className="flex items-center gap-2 mb-0.5 md:mb-1">
                            <Badge variant="outline" className="text-[9px] md:text-[10px] uppercase font-bold tracking-widest text-primary border-primary/20 bg-primary/5 px-1.5 h-5">Segment</Badge>
                            <span className="text-[9px] md:text-[10px] text-white/20 uppercase font-bold tracking-widest flex items-center gap-1">
                              <Calendar className="w-2.5 h-2.5 md:w-3 md:h-3" />
                              {new Date(album.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <h4 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                            {album.name}
                            <span className="text-white/10 text-xs md:text-sm font-normal">({albumMedia.length})</span>
                          </h4>
                        </div>
                      </div>

                      <MasonryGallery 
                        media={albumMedia} 
                        artistId={artist.id}
                        onView={(id) => {
                          const totalIndex = allMedia?.findIndex(m => m.id === id);
                          if (totalIndex !== undefined && totalIndex !== -1) {
                            setViewerIndex(totalIndex);
                          }
                        }}
                      />
                    </section>
                  );
                })}
              </div>
            ) : isGalleryLoading || (albums === null && !albumsError) || (albums && albums.length > 0 && !groupedMedia) ? (
              <div className="flex gap-4 md:gap-6">
                {[...Array(4)].map((_, i) => <div key={i} className="flex-1 aspect-[3/4] bg-white/5 rounded-xl animate-pulse" />)}
              </div>
            ) : (
              <div className="py-20 text-center text-white/10 uppercase tracking-[0.3em] font-bold text-xs md:text-sm">Archive Registry Empty</div>
            )}
          </div>
        )}

        {allMedia && (
          <MediaViewer 
            isOpen={viewerIndex !== null}
            onClose={() => setViewerIndex(null)}
            mediaList={allMedia}
            currentIndex={viewerIndex || 0}
            onIndexChange={setViewerIndex}
          />
        )}
      </div>
    </TooltipProvider>
  );
}
