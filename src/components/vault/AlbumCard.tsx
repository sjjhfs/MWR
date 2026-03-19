
"use client";

import Image from 'next/image';
import Link from 'next/link';
import { MoreVertical, Trash2, Edit2, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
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
import { useState } from 'react';

interface AlbumCardProps {
  album: any;
}

export function AlbumCard({ album }: AlbumCardProps) {
  const db = useFirestore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  const mediaQuery = useMemoFirebase(() => {
    if (!db || !album.artistId || !album.id) return null;
    return collection(db, 'artists', album.artistId, 'albums', album.id, 'media');
  }, [db, album.artistId, album.id]);

  const { data: media } = useCollection(mediaQuery);
  
  const albumMediaCount = media ? media.length : 0;
  // Fallback cover if coverMediaId is not set or media not loaded
  const coverImage = album.coverUrl || `https://picsum.photos/seed/${album.id}/600/600`;

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    const name = prompt("Edit album name:", album.name);
    if (name && db) {
      const albumRef = doc(db, 'artists', album.artistId, 'albums', album.id);
      updateDocumentNonBlocking(albumRef, { name, updatedAt: new Date().toISOString() });
    }
  };

  const handleDelete = () => {
    if (db) {
      const albumRef = doc(db, 'artists', album.artistId, 'albums', album.id);
      deleteDocumentNonBlocking(albumRef);
    }
  };

  return (
    <>
      <Link href={`/dashboard/albums/${album.id}?artistId=${album.artistId}`}>
        <div className="group bg-mwr-card rounded-2xl border border-white/5 hover:border-secondary/50 transition-all duration-300">
          <div className="p-3">
            <div className="relative aspect-square rounded-xl overflow-hidden mb-4">
              <Image 
                src={coverImage}
                alt={album.name}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                data-ai-hint="album cover"
              />
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors" />
            </div>
            
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0 pr-2">
                <h3 className="text-lg font-bold text-white truncate group-hover:text-secondary transition-colors">
                  {album.name}
                </h3>
                <div className="flex items-center gap-2 text-white/50 text-xs mt-1">
                  <ImageIcon className="w-3 h-3" />
                  <span>{albumMediaCount} {albumMediaCount === 1 ? 'File' : 'Files'}</span>
                </div>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.preventDefault()}>
                  <button className="p-2 text-white/40 hover:text-white transition-colors">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-mwr-card border-white/10 text-white">
                  <DropdownMenuItem onClick={handleEdit} className="gap-2 focus:bg-primary/20">
                    <Edit2 className="w-4 h-4" />
                    Edit Name
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={(e) => { e.preventDefault(); setShowDeleteDialog(true); }}
                    className="gap-2 focus:bg-destructive/20 text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Album
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </Link>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-mwr-card border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this album?</AlertDialogTitle>
            <AlertDialogDescription>
              All media within <b>{album.name}</b> will be removed. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
