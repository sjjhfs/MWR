
"use client";

import Image from 'next/image';
import Link from 'next/link';
import { MoreVertical, Trash2, Edit2, Image as ImageIcon, Video } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';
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
  minimalist?: boolean;
}

export function AlbumCard({ album, minimalist = false }: AlbumCardProps) {
  const db = useFirestore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  
  const mediaQuery = useMemoFirebase(() => {
    if (!db || !album.artistId || !album.id) return null;
    return collection(db, 'artists', album.artistId, 'albums', album.id, 'media');
  }, [db, album.artistId, album.id]);

  const { data: media } = useCollection(mediaQuery);
  
  const albumMediaCount = media ? media.length : 0;
  const isVideoAlbum = media?.some(m => m.mediaType === 'video');
  const coverImage = album.coverUrl || `https://picsum.photos/seed/${album.id}/600/600`;

  const handleDelete = () => {
    if (db) {
      const albumRef = doc(db, 'artists', album.artistId, 'albums', album.id);
      deleteDocumentNonBlocking(albumRef);
    }
  };

  if (minimalist) {
    return (
      <>
        <div className="group relative aspect-[3/4] bg-mwr-card overflow-hidden hover:z-10 transition-all duration-300">
          <Link href={`/dashboard/albums/${album.id}?artistId=${album.artistId}`} className="block w-full h-full">
            <Image 
              src={coverImage}
              alt={album.name}
              fill
              loading="lazy"
              className="object-cover transition-transform duration-700 group-hover:scale-110"
              sizes="(max-width: 768px) 50vw, 16vw"
              data-ai-hint="minimal album thumbnail"
            />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-300" />
            
            {isVideoAlbum && (
              <div className="absolute top-2 right-2 p-1 bg-black/40 backdrop-blur-md rounded-md text-white/80">
                <Video className="w-3 h-3" />
              </div>
            )}
          </Link>
          
          <div className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="p-1 text-white/60 hover:text-white bg-black/60 rounded-md backdrop-blur-sm border border-white/5">
                  <MoreVertical className="w-3.5 h-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-mwr-card border-white/10 text-white">
                <DropdownMenuItem onClick={() => setShowRenameDialog(true)} className="gap-2">
                  <Edit2 className="w-3.5 h-3.5" />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowDeleteDialog(true)} className="gap-2 text-destructive">
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <RenameAlbumDialog 
          open={showRenameDialog} 
          onOpenChange={setShowRenameDialog} 
          album={album} 
        />

        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent className="bg-mwr-card border-white/10">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete album?</AlertDialogTitle>
              <AlertDialogDescription>This removes <b>{album.name}</b> and all its contents.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-white/5 border-white/10">Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  return (
    <>
      <div className="group bg-mwr-card rounded-2xl border border-white/5 hover:border-secondary/50 transition-all duration-300 relative shadow-xl overflow-hidden">
        <Link href={`/dashboard/albums/${album.id}?artistId=${album.artistId}`} className="block p-4">
          <div className="relative aspect-square rounded-xl overflow-hidden mb-4 shadow-2xl">
            <Image 
              src={coverImage}
              alt={album.name}
              fill
              loading="lazy"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
              data-ai-hint="album cover"
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors" />
            {isVideoAlbum && (
              <div className="absolute top-3 right-3 p-2 bg-black/50 backdrop-blur-sm rounded-xl text-white">
                <Video className="w-4 h-4" />
              </div>
            )}
          </div>
          
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 pr-2">
              <h3 className="text-xl font-bold text-white truncate group-hover:text-secondary transition-colors">
                {album.name}
              </h3>
              <div className="flex items-center gap-2 text-white/50 text-xs mt-2">
                <ImageIcon className="w-3.5 h-3.5" />
                <span className="font-medium tracking-wide uppercase">{albumMediaCount} {albumMediaCount === 1 ? 'File' : 'Files'}</span>
              </div>
            </div>
          </div>
        </Link>
        
        <div className="absolute bottom-4 right-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-2 text-white/40 hover:text-white transition-colors bg-white/5 rounded-xl hover:bg-white/10">
                <MoreVertical className="w-5 h-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-mwr-card border-white/10 text-white">
              <DropdownMenuItem 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  setShowRenameDialog(true); 
                }} 
                className="gap-2 focus:bg-primary/20"
              >
                <Edit2 className="w-4 h-4" />
                Rename Album
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={(e) => { 
                  e.stopPropagation(); 
                  setShowDeleteDialog(true); 
                }}
                className="gap-2 focus:bg-destructive/20 text-destructive"
              >
                <Trash2 className="w-4 h-4" />
                Delete Album
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <RenameAlbumDialog 
        open={showRenameDialog} 
        onOpenChange={setShowRenameDialog} 
        album={album} 
      />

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
