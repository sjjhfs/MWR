"use client";

import Image from 'next/image';
import Link from 'next/link';
import { MoreVertical, Edit2, Trash2, Folder, Files, Heart } from 'lucide-react';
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
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

interface ArtistCardProps {
  artist: any;
}

export function ArtistCard({ artist }: ArtistCardProps) {
  const db = useFirestore();
  const { user } = useUser();
  const { isAdmin } = useVaultAuth();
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

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (db) {
      updateDocumentNonBlocking(doc(db, 'artists', artist.id), { 
        isFavorite: !artist.isFavorite, 
        updatedAt: new Date().toISOString() 
      });
    }
  };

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

  const handleCardClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    sessionStorage.setItem('vault_scroll_registry_id', artist.id);
    sessionStorage.setItem('vault_scroll_registry_top', rect.top.toString());
  };

  const albumCount = albums ? albums.length : 0;
  const assetCount = (artist.totalMediaCount !== undefined && artist.totalMediaCount !== null) 
    ? Number(artist.totalMediaCount) 
    : 0;

  return (
    <>
      <Link 
        href={`/dashboard/artists/${artist.id}`}
        onClick={handleCardClick}
        data-card-id={artist.id}
      >
        <div className="group glass-card rounded-2xl md:rounded-[2.5rem] p-2 md:p-3 transition-all duration-700">
          <div className="relative aspect-[3/4] md:aspect-[9/16] overflow-hidden rounded-xl md:rounded-[2rem] bg-black/20">
            {artist.isFavorite && (
              <div className="absolute top-3 left-3 md:top-4 md:left-4 z-20 animate-in zoom-in duration-300">
                <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-red-500/20 backdrop-blur-xl border border-red-500/30 flex items-center justify-center shadow-lg">
                  <Heart className="w-3.5 h-3.5 md:w-4 md:h-4 text-red-500 fill-current" />
                </div>
              </div>
            )}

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
                  className="w-full h-full object-cover transition-transform duration-[2000ms] group-hover:scale-125"
                  loading="lazy"
                />
              </div>
            ))}
            
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            
            <div className="absolute top-3 right-3 md:top-4 md:right-4 z-10">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                    }}
                    className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-white/10 backdrop-blur-xl flex items-center justify-center text-white hover:bg-primary border border-white/10 transition-all shadow-xl"
                  >
                    <MoreVertical className="w-4 h-4 md:w-5 md:h-5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-black/60 backdrop-blur-2xl border-white/10 text-white rounded-xl p-2">
                  <DropdownMenuItem onClick={handleToggleFavorite} className="rounded-lg focus:bg-primary/20 gap-2">
                    <Heart className={cn("w-4 h-4", artist.isFavorite && "fill-current text-red-500")} />
                    {artist.isFavorite ? 'Unfavorite' : 'Mark Favorite'}
                  </DropdownMenuItem>
                  
                  {isAdmin && (
                    <>
                      <DropdownMenuItem onClick={handleEdit} className="rounded-lg focus:bg-primary/20 gap-2">
                        <Edit2 className="w-4 h-4" /> Rename Registry
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowDeleteDialog(true); }} className="rounded-lg text-destructive focus:bg-destructive/20 gap-2">
                        <Trash2 className="w-4 h-4" /> Delete Folder
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="absolute bottom-4 left-4 right-4 md:bottom-8 md:left-8 md:right-8 z-10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-1 md:gap-2">
                <h3 className="text-lg md:text-2xl font-headline font-bold text-white group-hover:text-primary transition-colors tracking-tight leading-tight truncate">
                  {artist.name}
                </h3>
                
                {isAlbumsLoading ? (
                  <Skeleton className="h-4 w-20 bg-white/10" />
                ) : (
                  <div className="flex items-center gap-2 md:gap-3 shrink-0">
                    <div className="flex items-center gap-1 text-white/40 text-[10px] md:text-[11px] font-bold">
                      <Folder className="w-3 md:w-3.5 h-3 md:h-3.5 text-primary/60" />
                      <span>{albumCount}</span>
                    </div>
                    <div className="flex items-center gap-1 text-white/40 text-[10px] md:text-[11px] font-bold">
                      <Files className="w-3 md:w-3.5 h-3 md:h-3.5 text-secondary/60" />
                      <span>{assetCount}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Link>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-black/60 backdrop-blur-3xl border-white/10 text-white rounded-[2rem]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-bold font-headline">Wipe Artist Folder?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/40">
              All archived data for <b className="text-white">{artist.name}</b> will be permanently purged from the vault hierarchy.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3">
            <AlertDialogCancel className="bg-white/5 border-white/5 text-white h-12 rounded-xl">Abort</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90 text-white font-bold h-12 rounded-xl">Wipe Registry</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}