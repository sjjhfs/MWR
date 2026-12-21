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

interface AlbumCardProps {
  album: any;
  isLoading?: boolean;
}

export function AlbumCard({ album, isLoading = false }: AlbumCardProps) {
  const db = useFirestore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  
  // Real-time synchronization logic:
  // We prioritize the persistent 'mediaCount' which is kept in sync via atomic operations.
  // We avoid the 0-flicker by checking specifically for undefined/null states.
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
        <div className="group bg-mwr-card rounded-2xl overflow-hidden border border-white/5 hover:border-secondary/50 transition-all duration-500 hover:shadow-[0_10px_40px_-15px_rgba(247,168,38,0.3)]">
          <div className="relative aspect-[9/16] overflow-hidden bg-black">
            <Image 
              src={coverImage}
              alt={album.name}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-110"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              unoptimized={coverImage.startsWith('data:')}
            />
            
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80" />
            
            <div className="absolute top-4 right-4 z-10">
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <button 
                    className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-secondary transition-colors border border-white/10"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-mwr-card border-white/10 text-white">
                  <DropdownMenuItem 
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowRenameDialog(true); }} 
                    className="gap-2 focus:bg-secondary/20"
                  >
                    <Edit2 className="w-4 h-4" />
                    Rename Album
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowDeleteDialog(true); }}
                    className="gap-2 focus:bg-destructive/20 text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Album
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="absolute bottom-6 left-6 right-6 z-10">
              <h3 className="text-2xl font-headline font-bold text-white truncate group-hover:text-secondary transition-colors tracking-tight">
                {album.name}
              </h3>
              <div className="flex items-center gap-2 text-white/50 text-[10px] mt-2 uppercase font-bold tracking-widest">
                <ImageIcon className="w-3 h-3 text-secondary" />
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
        <AlertDialogContent className="bg-mwr-card border-white/10" onClick={(e) => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this album?</AlertDialogTitle>
            <AlertDialogDescription>
              All media within <b>{album.name}</b> will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10 hover:bg-white/10 text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete} 
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Delete Album
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
