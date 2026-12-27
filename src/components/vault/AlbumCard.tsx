"use client";

import Image from 'next/image';
import Link from 'next/link';
import { MoreVertical, Trash2, Edit2, Image as ImageIcon, Loader2, Heart } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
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
import { useState } from 'react';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { RenameAlbumDialog } from './RenameAlbumDialog';
import { cn } from '@/lib/utils';

interface AlbumCardProps {
  album: any;
  isLoading?: boolean;
}

export function AlbumCard({ album, isLoading = false }: AlbumCardProps) {
  const db = useFirestore();
  const { isAdmin } = useVaultAuth();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  
  const assetCount = (album.mediaCount !== undefined && album.mediaCount !== null) 
    ? Number(album.mediaCount) 
    : null;
    
  const coverImage = album.coverUrl || `https://picsum.photos/seed/${album.id}/800/1422`;

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (db) {
      const albumRef = doc(db, 'artists', album.artistId, 'albums', album.id);
      updateDocumentNonBlocking(albumRef, { 
        isFavorite: !album.isFavorite, 
        updatedAt: new Date().toISOString() 
      });
    }
  };

  const handleDelete = () => {
    if (db) {
      const albumRef = doc(db, 'artists', album.artistId, 'albums', album.id);
      deleteDocumentNonBlocking(albumRef);
    }
  };

  const handleCardClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    sessionStorage.setItem('vault_scroll_artist_detail_id', album.id);
    sessionStorage.setItem('vault_scroll_artist_detail_top', rect.top.toString());
  };

  return (
    <>
      <Link 
        href={`/dashboard/albums/${album.id}?artistId=${album.artistId}`}
        onClick={handleCardClick}
        data-card-id={album.id}
      >
        <div className="group glass-card rounded-2xl md:rounded-[2.5rem] p-2 md:p-3 transition-all duration-700">
          <div className="relative aspect-[3/4] md:aspect-[9/16] overflow-hidden rounded-xl md:rounded-[2rem] bg-black/20">
            {album.isFavorite && (
              <div className="absolute top-3 left-3 md:top-4 md:left-4 z-20 animate-in zoom-in duration-300">
                <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-red-500/20 backdrop-blur-xl border border-red-500/30 flex items-center justify-center shadow-lg">
                  <Heart className="w-3.5 h-3.5 md:w-4 md:h-4 text-red-500 fill-current" />
                </div>
              </div>
            )}

            <Image 
              src={coverImage}
              alt={album.name}
              fill
              className="object-cover transition-transform duration-[2000ms] group-hover:scale-125"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              unoptimized={coverImage.startsWith('data:')}
            />
            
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
                    className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-white/10 backdrop-blur-xl flex items-center justify-center text-white hover:bg-secondary border border-white/10 transition-all shadow-xl"
                  >
                    <MoreVertical className="w-4 h-4 md:w-5 md:h-5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-black/60 backdrop-blur-2xl border-white/10 text-white rounded-xl p-2">
                  <DropdownMenuItem onClick={handleToggleFavorite} className="rounded-lg focus:bg-secondary/20 gap-2">
                    <Heart className={cn("w-4 h-4", album.isFavorite && "fill-current text-red-500")} />
                    {album.isFavorite ? 'Unfavorite' : 'Mark Favorite'}
                  </DropdownMenuItem>

                  {isAdmin && (
                    <>
                      <DropdownMenuItem 
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowRenameDialog(true); }} 
                        className="rounded-lg focus:bg-secondary/20 gap-2"
                      >
                        <Edit2 className="w-4 h-4" />
                        Rename Album
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowDeleteDialog(true); }}
                        className="rounded-lg text-destructive focus:bg-destructive/20 gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete Album
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="absolute bottom-4 left-4 right-4 md:bottom-8 md:left-8 md:right-8 z-10 flex items-center justify-between gap-2">
              <h3 className="text-lg md:text-2xl font-headline font-bold text-white group-hover:text-secondary transition-colors tracking-tight leading-tight truncate">
                {album.name}
              </h3>
              <div className="flex items-center gap-1 text-white/40 text-[10px] md:text-[11px] font-bold shrink-0">
                <ImageIcon className="w-3 md:w-3.5 h-3 md:h-3.5 text-secondary/60" />
                <span>
                  {assetCount !== null ? assetCount : <Loader2 className="w-3 h-3 animate-spin" />}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>

      <RenameAlbumDialog open={showRenameDialog} onOpenChange={setShowRenameDialog} album={album} />

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-black/60 backdrop-blur-3xl border-white/10 text-white rounded-[2rem]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-bold font-headline">Delete this album?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/40">
              All media within <b className="text-white">{album.name}</b> will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3">
            <AlertDialogCancel className="bg-white/5 border-white/5 text-white h-12 rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete} 
              className="bg-destructive hover:bg-destructive/90 text-white font-bold h-12 rounded-xl"
            >
              Delete Album
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}