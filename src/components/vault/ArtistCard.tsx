
"use client";

import Image from 'next/image';
import Link from 'next/link';
import { MoreVertical, Edit2, Trash2, Folder, Hash, Loader2 } from 'lucide-react';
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
  
  const albumsQuery = useMemoFirebase(() => {
    if (!db || !artist.id || !user) return null;
    return collection(db, 'artists', artist.id, 'albums');
  }, [db, artist.id, user]);

  const { data: albums, isLoading: isAlbumsLoading } = useCollection(albumsQuery);

  const allCovers = useMemo(() => {
    const list = [];
    if (artist.coverImageUrl) list.push(artist.coverImageUrl);
    if (albums) {
      albums.forEach(a => { if(a.coverUrl) list.push(a.coverUrl); });
    }
    if (list.length === 0) list.push(`https://picsum.photos/seed/${artist.id}/1200/800`);
    return list;
  }, [artist.coverImageUrl, albums, artist.id]);

  useEffect(() => {
    if (allCovers.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentThumbIndex((prev) => (prev + 1) % allCovers.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [allCovers]);

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const name = prompt("Rename artist registry:", artist.name);
    if (name && db) {
      updateDocumentNonBlocking(doc(db, 'artists', artist.id), { name, updatedAt: new Date().toISOString() });
    }
  };

  const handleDelete = () => {
    if (db) {
      deleteDocumentNonBlocking(doc(db, 'artists', artist.id));
    }
  };

  const albumCount = albums ? albums.length : (isAlbumsLoading ? null : 0);
  
  // VERIFIED METADATA SYNC LOGIC:
  // We prioritize the current valid database value. 
  // We only show the loader if the value is explicitly missing (first load).
  // We retain valid existing counts during background reconciliations.
  const assetCount = (artist.totalMediaCount !== undefined && artist.totalMediaCount !== null) 
    ? Number(artist.totalMediaCount) 
    : null;

  return (
    <>
      <Link href={`/dashboard/artists/${artist.id}`}>
        <div className="group bg-mwr-card rounded-2xl overflow-hidden border border-white/5 hover:border-primary/50 transition-all duration-500 hover:shadow-[0_10px_40px_-15px_rgba(81,161,242,0.3)]">
          <div className="relative aspect-[9/16] overflow-hidden bg-black">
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
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  loading="lazy"
                />
              </div>
            ))}
            
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80" />
            
            <div className="absolute top-4 right-4 z-10">
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <button className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-primary border border-white/10 transition-colors">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-mwr-card border-white/10 text-white">
                  <DropdownMenuItem onClick={handleEdit} className="focus:bg-primary/20">Rename Registry</DropdownMenuItem>
                  <DropdownMenuItem onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowDeleteDialog(true); }} className="text-destructive focus:bg-destructive/20">Delete Folder</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="absolute bottom-6 left-6 right-6 z-10">
              <h3 className="text-2xl font-headline font-bold text-white truncate group-hover:text-primary transition-colors tracking-tight">
                {artist.name}
              </h3>
              <div className="flex items-center gap-4 mt-2">
                <div className="flex items-center gap-1.5 text-white/50 text-[10px] uppercase font-bold tracking-widest">
                  <Folder className="w-3 h-3 text-primary" />
                  <span>
                    {albumCount !== null ? `${albumCount} Segments` : <Loader2 className="w-3 h-3 animate-spin" />}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-white/50 text-[10px] uppercase font-bold tracking-widest">
                  <Hash className="w-3 h-3 text-secondary" />
                  <span>
                    {assetCount !== null ? `${assetCount} Assets` : <Loader2 className="w-3 h-3 animate-spin" />}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Link>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-mwr-card border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Artist Registry?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/60">
              All assets and albums for <b>{artist.name}</b> will be permanently wiped from the vault. This action is irreversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10 text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90 text-white font-bold">Wipe Folder</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
