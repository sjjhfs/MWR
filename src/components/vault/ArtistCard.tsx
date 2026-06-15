
"use client";

import Image from 'next/image';
import Link from 'next/link';
import { MoreVertical, Edit2, Trash2, Folder } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
import { updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useState, useEffect, useMemo } from 'react';
import { cn } from '@/lib/utils';

interface ArtistCardProps {
  artist: any;
}

export function ArtistCard({ artist }: ArtistCardProps) {
  const db = useFirestore();
  const { user } = useUser();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [currentThumbIndex, setCurrentThumbIndex] = useState(0);
  
  // Fetch albums for this specific artist to get thumbnails
  const albumsQuery = useMemoFirebase(() => {
    if (!db || !artist.id || !user) return null;
    return collection(db, 'artists', artist.id, 'albums');
  }, [db, artist.id, user]);

  const { data: albums, isLoading } = useCollection(albumsQuery);

  // Extract valid cover URLs from albums
  const albumCovers = useMemo(() => {
    if (!albums) return [];
    return albums
      .map(a => a.coverUrl)
      .filter(url => !!url);
  }, [albums]);

  // Combine artist's own cover with album covers
  const allCovers = useMemo(() => {
    const list = [];
    if (artist.artistCoverImageUrl) {
      list.push(artist.artistCoverImageUrl);
    }
    
    // Add album covers
    list.push(...albumCovers);
    
    // Fallback if absolutely nothing is found
    if (list.length === 0) {
      list.push(`https://picsum.photos/seed/${artist.id}/1200/800`);
    }
    return list;
  }, [artist.artistCoverImageUrl, albumCovers, artist.id]);

  // Rotation effect: cycles through artist cover and album covers
  useEffect(() => {
    if (allCovers.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentThumbIndex((prev) => (prev + 1) % allCovers.length);
    }, 3500); // Cross-fade every 3.5 seconds

    return () => clearInterval(interval);
  }, [allCovers]);

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const name = prompt("Edit artist name:", artist.name);
    if (name && db) {
      const artistRef = doc(db, 'artists', artist.id);
      updateDocumentNonBlocking(artistRef, { name, updatedAt: new Date().toISOString() });
    }
  };

  const handleDelete = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (db) {
      const artistRef = doc(db, 'artists', artist.id);
      deleteDocumentNonBlocking(artistRef);
    }
  };

  const albumCount = albums ? albums.length : 0;

  return (
    <>
      <Link href={`/dashboard/artists/${artist.id}`}>
        <div className="group bg-mwr-card rounded-2xl overflow-hidden border border-white/5 hover:border-primary/50 transition-all duration-500 hover:shadow-[0_10px_40px_-15px_rgba(81,161,242,0.3)]">
          <div className="relative aspect-auto min-h-[240px] overflow-hidden bg-black">
            {allCovers.map((url, idx) => (
              <div 
                key={`${url}-${idx}`}
                className={cn(
                  "absolute inset-0 transition-opacity duration-1000 ease-in-out",
                  idx === currentThumbIndex ? "opacity-100" : "opacity-0"
                )}
              >
                <img 
                  src={url}
                  alt={artist.name}
                  className="w-full h-auto min-h-[240px] object-cover transition-transform duration-700 group-hover:scale-110"
                  priority={idx === 0 ? "true" : undefined}
                />
              </div>
            ))}
            
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80" />
            
            <div className="absolute top-4 right-4 z-10">
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <button 
                    className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-primary transition-colors border border-white/10"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-mwr-card border-white/10 text-white">
                  <DropdownMenuItem onClick={handleEdit} className="gap-2 focus:bg-primary/20">
                    <Edit2 className="w-4 h-4" />
                    Edit Name
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowDeleteDialog(true); }}
                    className="gap-2 focus:bg-destructive/20 text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Artist
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="absolute bottom-6 left-6 right-6 z-10">
              <h3 className="text-2xl font-headline font-bold text-white truncate group-hover:text-primary transition-colors tracking-tight">
                {artist.name}
              </h3>
              <div className="flex items-center gap-2 text-white/50 text-[10px] mt-2 uppercase font-bold tracking-widest">
                <Folder className="w-3 h-3 text-primary" />
                <span>{isLoading ? 'Scanning Vault...' : `${albumCount} ${albumCount === 1 ? 'Album' : 'Albums'}`}</span>
              </div>
            </div>
          </div>
        </div>
      </Link>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-mwr-card border-white/10" onClick={(e) => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this artist?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All albums and media for <b>{artist.name}</b> will be permanently removed from the vault.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10 hover:bg-white/10 text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Delete Artist
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
