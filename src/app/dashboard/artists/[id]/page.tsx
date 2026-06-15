
"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { AlbumCard } from '@/components/vault/AlbumCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { AlbumMediaSection } from '@/components/vault/AlbumMediaSection';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  ArrowLeft, 
  Loader2, 
  SearchX, 
  LayoutGrid, 
  Images, 
  Clock,
  Hash,
  SortAsc
} from 'lucide-react';
import { AddAlbumDialog } from '@/components/vault/AddAlbumDialog';
import { useDoc, useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection, query, orderBy } from 'firebase/firestore';
import { useState, useMemo, useCallback } from 'react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type SortMode = 'name' | 'added' | 'quantity';

export default function ArtistDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const db = useFirestore();
  const { user, isUserLoading: isAuthLoading } = useUser();
  
  const [viewMode, setViewMode] = useState<'albums' | 'gallery'>('albums');
  const [sortMode, setSortMode] = useState<SortMode>('added');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [allGalleryMedia, setAllGalleryMedia] = useState<any[]>([]);
  
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';

  const artistRef = useMemoFirebase(() => {
    if (!db || !id || !user) return null;
    return doc(db, 'artists', id as string);
  }, [db, id, user]);

  const albumsQuery = useMemoFirebase(() => {
    if (!db || !id || isAuthLoading || !user?.uid) return null;
    return query(collection(db, 'artists', id as string, 'albums'), orderBy('createdAt', 'desc'));
  }, [db, id, isAuthLoading, user?.uid]);

  const { data: artist, isLoading: isArtistLoading } = useDoc(artistRef);
  const { data: albums, isLoading: isAlbumsLoading } = useCollection(albumsQuery);

  // Sorting logic for albums
  const sortedAlbums = useMemo(() => {
    if (!albums) return [];
    
    let result = [...albums].filter(album => 
      album.name.toLowerCase().includes(searchQuery)
    );

    switch (sortMode) {
      case 'name':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'quantity':
        result.sort((a, b) => (Number(b.mediaCount) || 0) - (Number(a.mediaCount) || 0));
        break;
      case 'added':
      default:
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
    }

    return result;
  }, [albums, sortMode, searchQuery]);

  // Handle media aggregation for the global viewer
  const handleMediaLoaded = useCallback((albumId: string, media: any[]) => {
    setAllGalleryMedia(prev => {
      const otherMedia = prev.filter(m => m.albumId !== albumId);
      const combined = [...otherMedia, ...media];
      // Keep sorted newest first overall for the viewer
      return combined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    });
  }, []);

  const getSortIcon = () => {
    switch(sortMode) {
      case 'added': return <Clock className="w-4 h-4" />;
      case 'quantity': return <Hash className="w-4 h-4" />;
      case 'name':
      default: return <SortAsc className="w-4 h-4" />;
    }
  };

  const getSortLabel = () => {
    switch(sortMode) {
      case 'name': return 'Alphabetical (A-Z)';
      case 'quantity': return 'File Quantity (Most First)';
      case 'added': return 'Recently Added';
      default: return 'Sort Albums';
    }
  };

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
    <TooltipProvider>
      <DashboardLayout>
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                onClick={() => router.push('/dashboard')}
                className="w-10 h-10 p-0 rounded-full hover:bg-white/5 shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-3xl md:text-5xl font-headline font-bold text-white tracking-tight">{artist.name}</h1>
                <p className="text-muted-foreground text-sm uppercase tracking-widest font-bold mt-1">
                  {isAlbumsLoading ? (
                    <span className="flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin" /> Loading Vault...</span>
                  ) : (
                    viewMode === 'albums' ? `${albums?.length || 0} Albums` : `${allGalleryMedia.length} Assets`
                  )}
                </p>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <DropdownMenu>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-10 w-10 bg-white/5 border border-white/5 hover:bg-white/10 text-white/60">
                        {isAlbumsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : getSortIcon()}
                      </Button>
                    </DropdownMenuTrigger>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{getSortLabel()}</p>
                  </TooltipContent>
                </Tooltip>
                <DropdownMenuContent align="end" className="bg-mwr-card border-white/10 text-white min-w-[180px]">
                  <DropdownMenuItem onClick={() => setSortMode('added')} className="gap-2 focus:bg-primary/20">
                    <Clock className="w-4 h-4" />
                    Date Added
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortMode('name')} className="gap-2 focus:bg-primary/20">
                    <SortAsc className="w-4 h-4" />
                    Alphabetical (A-Z)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setSortMode('quantity')} className="gap-2 focus:bg-primary/20">
                    <Hash className="w-4 h-4" />
                    {isAlbumsLoading ? 'Loading...' : 'File Quantity (Most First)'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setViewMode('albums')}
                      className={cn(
                        "h-8 w-8 rounded-lg transition-all",
                        viewMode === 'albums' ? "bg-primary text-primary-foreground shadow-lg" : "text-white/40 hover:text-white"
                      )}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Album View</p>
                  </TooltipContent>
                </Tooltip>
                
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setViewMode('gallery')}
                      className={cn(
                        "h-8 w-8 rounded-lg transition-all",
                        viewMode === 'gallery' ? "bg-primary text-primary-foreground shadow-lg" : "text-white/40 hover:text-white"
                      )}
                    >
                      <Images className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Gallery View</p>
                  </TooltipContent>
                </Tooltip>
              </div>

              <div className="flex items-center gap-2">
                <AddAlbumDialog artistId={artist.id} artistName={artist.name}>
                  <Button 
                    className="bg-secondary hover:bg-secondary/90 text-secondary-foreground font-semibold gap-2 h-10 px-6 rounded-xl"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline">Add Album</span>
                  </Button>
                </AddAlbumDialog>
              </div>
            </div>
          </div>

          {isAlbumsLoading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : !albums || albums.length === 0 ? (
            <div className="h-[40vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center">
              <h3 className="text-xl font-bold mb-2 text-white">Empty Gallery</h3>
              <p className="text-muted-foreground mb-8">This artist doesn't have any albums yet.</p>
              <AddAlbumDialog artistId={artist.id} artistName={artist.name}>
                <Button variant="outline">Create First Album</Button>
              </AddAlbumDialog>
            </div>
          ) : viewMode === 'albums' ? (
            sortedAlbums.length === 0 ? (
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
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                {sortedAlbums.map((album) => (
                  <AlbumCard 
                    key={album.id} 
                    album={album} 
                    isLoading={isAlbumsLoading}
                  />
                ))}
              </div>
            )
          ) : (
            <div className="space-y-12">
              {sortedAlbums.map((album) => (
                <AlbumMediaSection 
                  key={album.id}
                  artistId={artist.id}
                  album={album}
                  onMediaLoaded={handleMediaLoaded}
                  onViewMedia={(mediaId) => {
                    const idx = allGalleryMedia.findIndex(m => m.id === mediaId);
                    if (idx !== -1) setViewerIndex(idx);
                  }}
                />
              ))}
            </div>
          )}

          <MediaViewer 
            isOpen={viewerIndex !== null}
            onClose={() => setViewerIndex(null)}
            mediaList={allGalleryMedia}
            currentIndex={viewerIndex || 0}
            onIndexChange={setViewerIndex}
          />
        </div>
      </DashboardLayout>
    </TooltipProvider>
  );
}
