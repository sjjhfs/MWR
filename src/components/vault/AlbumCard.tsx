"use client";

import Image from 'next/image';
import Link from 'next/link';
import { MoreVertical, Trash2, Edit2, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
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
import { RenameAlbumDialog } from './RenameAlbumDialog';
import { cn } from '@/lib/utils';

interface AlbumCardProps {
  album: any;
  isLoading?: boolean;
}

export function AlbumCard({ album, isLoading = false }: AlbumCardProps) {
  const db = useFirestore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  
  const assetCount = (album.mediaCount !== undefined && album.mediaCount !== null) 
    ? Number(album.mediaCount) 
    : null;
    
  const coverImage = album.coverUrl || `https://picsum.photos/seed/${album.id}/800/1422`;

  const handleDelete = () => {
    if (db) {
      const albumRef = doc(db, 'artists', album.artistId, 'albums', album.id);
      deleteDocumentNonBlocking(albumRef);
    }
  };

  return (
    <>
      <Link href={`/dashboard/albums/${album.id}?artistId=${album.artistId}`}>
        <div className="group glass-card rounded-[2.5rem] p-3 transition-all duration-700">
          <div className="relative aspect-[9/16] overflow-hidden rounded-[2rem] bg-black/20">
            <Image 
              src={coverImage}
              alt={album.name}
              fill
              className="object-cover transition-transform duration-[2000ms] group-hover:scale-125"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              unoptimized={coverImage.startsWith('data:')}
            />
            
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            
            <div className="absolute top-4 right-4 z-10">
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <button 
                    className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-xl flex items-center justify-center text-white hover:bg-secondary border border-white/10 transition-all shadow-xl"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-black/60 backdrop-blur-2xl border-white/10 text-white rounded-xl p-2">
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
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="absolute bottom-8 left-8 right-8 z-10">
              <div className="inline-flex h-6 px-3 items-center rounded-full bg-secondary/20 backdrop-blur-md border border-secondary/30 mb-3">
                <span className="text-[10px] font-bold text-secondary uppercase tracking-[0.2em]">Album Segment</span>
              </div>
              <h3 className="text-2xl font-headline font-bold text-white group-hover:text-secondary transition-colors tracking-tight leading-tight">
                {album.name}
              </h3>
              <div className="flex items-center gap-2 mt-4 text-white/40 text-[10px] uppercase font-bold tracking-widest">
                <ImageIcon className="w-3.5 h-3.5 text-secondary/60" />
                <span>
                  {assetCount !== null ? `${assetCount} ${assetCount === 1 ? 'File' : 'Files'}` : <Loader2 className="w-3 h-3 animate-spin" />}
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
