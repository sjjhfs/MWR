
"use client";

import Image from 'next/image';
import Link from 'next/link';
import { MoreVertical, Edit2, Trash2, Folder } from 'lucide-react';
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

interface ArtistCardProps {
  artist: any;
}

export function ArtistCard({ artist }: ArtistCardProps) {
  const db = useFirestore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  
  // Progressive Loading: Only fetch albums for this specific artist
  const albumsQuery = useMemoFirebase(() => {
    if (!db || !artist.id) return null;
    return collection(db, 'artists', artist.id, 'albums');
  }, [db, artist.id]);

  const { data: albums, isLoading } = useCollection(albumsQuery);

  const handleEdit = (e: React.MouseEvent) => {
    e.preventDefault();
    const name = prompt("Edit artist name:", artist.name);
    if (name && db) {
      const artistRef = doc(db, 'artists', artist.id);
      updateDocumentNonBlocking(artistRef, { name, updatedAt: new Date().toISOString() });
    }
  };

  const handleDelete = () => {
    if (db) {
      const artistRef = doc(db, 'artists', artist.id);
      deleteDocumentNonBlocking(artistRef);
    }
  };

  const coverImage = artist.artistCoverImageUrl || `https://picsum.photos/seed/${artist.id}/600/800`;
  const albumCount = albums ? albums.length : 0;

  return (
    <>
      <Link href={`/dashboard/artists/${artist.id}`}>
        <div className="group bg-mwr-card rounded-2xl overflow-hidden border border-white/5 hover:border-primary/50 transition-all duration-300 hover:shadow-[0_10px_40px_-15px_rgba(81,161,242,0.3)]">
          <div className="relative aspect-[3/4] overflow-hidden">
            <Image 
              src={coverImage}
              alt={artist.name}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-110"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
              priority={false}
              data-ai-hint="artist portrait"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />
            
            <div className="absolute top-4 right-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.preventDefault()}>
                  <button className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-primary transition-colors">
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
                    Delete Artist
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="absolute bottom-4 left-4 right-4">
              <h3 className="text-xl font-bold text-white truncate group-hover:text-primary transition-colors">
                {artist.name}
              </h3>
              <div className="flex items-center gap-2 text-white/60 text-sm mt-1">
                <Folder className="w-3 h-3" />
                <span>{isLoading ? 'Loading...' : `${albumCount} ${albumCount === 1 ? 'Album' : 'Albums'}`}</span>
              </div>
            </div>
          </div>
        </div>
      </Link>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-mwr-card border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this artist?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All albums and media for <b>{artist.name}</b> will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10 hover:bg-white/10">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
