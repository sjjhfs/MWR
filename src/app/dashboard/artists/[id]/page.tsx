
"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { AlbumCard } from '@/components/vault/AlbumCard';
import { MediaCard } from '@/components/vault/MediaCard';
import { MediaViewer } from '@/components/vault/MediaViewer';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  ArrowLeft, 
  Loader2, 
  SearchX, 
  LayoutGrid, 
  Images, 
  ChevronRight, 
  Calendar, 
  SortAsc,
  Clock,
  Hash,
  AlertCircle
} from 'lucide-react';
import { AddAlbumDialog } from '@/components/vault/AddAlbumDialog';
import { useDoc, useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection, query, orderBy, collectionGroup, where } from 'firebase/firestore';
import { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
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
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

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
  
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';

  const artistRef = useMemoFirebase(() => {
    if (!db || !id) return null;
    return doc(db, 'artists', id as string);
  }, [db, id]);

  const albumsQuery = useMemoFirebase(() => {
    if (!db || !id || isAuthLoading || !user?.uid) return null;
    return query(collection(db, 'artists', id as string, 'albums'), orderBy('createdAt', 'desc'));
  }, [db, id, isAuthLoading, user?.uid]);

  const { data: artist, isLoading: isArtistLoading } = useDoc(artistRef);
  const { data: albums, isLoading: isAlbumsLoading } = useCollection(albumsQuery);

  // Scoped query using artistId - LOAD IMMEDIATELY for background sync
  const allMediaQuery = useMemoFirebase(() => {
    // CRITICAL: Ensure we have a valid authenticated user UID before firing collectionGroup queries
    if (!db || isAuthLoading || !user?.uid || !id) return null;
    return query(
      collectionGroup(db, 'media'), 
      where('artistId', '==', id as string)
    );
  }, [db, user?.uid, isAuthLoading, id]);

  const { data: allMedia, isLoading: isMediaLoading, error: mediaError } = useCollection(allMediaQuery);

  const isQuotaExceeded = (mediaError as any)?.code === 'resource-exhausted';
  const isIndexMissing = (mediaError as any)?.code === 'failed-precondition';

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

  // Hierarchical grouping for Gallery Mode
  const galleryData = useMemo(() => {
    if (!allMedia || !albums) return [];
    
    // Sort all media by newest first
    const sortedMedia = [...allMedia].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    
    // Group media by albumId
    const groups: Record<string, any[]> = {};
    sortedMedia.forEach(item => {
      if (!groups[item.albumId]) groups[item.albumId] = [];
      groups[item.albumId].push(item);
    });

    // Maintain the sorted album order (newest albums first)
    return sortedAlbums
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
  }, [allMedia, sortedAlbums, albums, searchQuery]);

  // Flat list for the MediaViewer lightbox
  const flatGalleryMedia = useMemo(() => {
    return galleryData.flatMap(g => g.media);
  }, [galleryData]);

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
                  {viewMode === 'albums' ? `${albums?.length || 0} Albums` : `${flatGalleryMedia.length} Assets`}
                </p>
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <DropdownMenu>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-10 w-10 bg-white/5 border border-white/5 hover:bg-white/10 text-white/60">
                        {getSortIcon()}
                      </Button>
                    </DropdownMenuTrigger>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Sort: {getSortLabel()}</p>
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
                    File Quantity (Most First)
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

          {isQuotaExceeded && (
            <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-white rounded-3xl p-6">
              <AlertCircle className="h-5 w-5" />
              <AlertTitle className="text-lg font-bold mb-1">Limit Reached</AlertTitle>
              <AlertDescription className="text-white/70">
                The daily free tier limit for Firestore has been reached. Gallery Mode is currently paused.
              </AlertDescription>
            </Alert>
          )}

          {isIndexMissing && (
            <Alert className="bg-amber-500/10 border-amber-500/20 text-white rounded-3xl p-6">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <AlertTitle className="text-lg font-bold mb-1">Index Required</AlertTitle>
              <AlertDescription className="text-white/70">
                A Firestore index is required for collection group queries. Please check the console for the index creation link.
              </AlertDescription>
            </Alert>
          )}

          {isArtistLoading || isAlbumsLoading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : viewMode === 'albums' ? (
            !albums || albums.length === 0 ? (
              <div className="h-[40vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center">
                <h3 className="text-xl font-bold mb-2 text-white">Empty Gallery</h3>
                <p className="text-muted-foreground mb-8">This artist doesn't have any albums yet.</p>
                <AddAlbumDialog artistId={artist.id} artistName={artist.name}>
                  <Button variant="outline">Create First Album</Button>
                </AddAlbumDialog>
              </div>
            ) : sortedAlbums && sortedAlbums.length === 0 ? (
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
                {sortedAlbums?.map((album) => (
                  <AlbumCard 
                    key={album.id} 
                    album={album} 
                  />
                ))}
              </div>
            )
          ) : (
            <div className="space-y-12">
              {isMediaLoading ? (
                <div className="flex flex-col items-center justify-center p-20 gap-4">
                  <Loader2 className="w-10 h-10 text-primary animate-spin" />
                  <p className="text-xs font-bold uppercase tracking-widest text-white/40">Synchronizing Artist Assets...</p>
                </div>
              ) : galleryData.length === 0 ? (
                <div className="h-[40vh] flex flex-col items-center justify-center text-center border-2 border-dashed border-white/5 rounded-3xl">
                  <Images className="w-12 h-12 text-white/10 mb-4" />
                  <p className="text-muted-foreground">No media assets found in this artist's albums.</p>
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
    </TooltipProvider>
  );
}
