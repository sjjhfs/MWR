
"use client";

import { Trash2, Check, Eye, Play, MoreVertical, Heart, Image as ImageIcon } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { doc, increment } from 'firebase/firestore';
import { updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useVaultAuth } from '@/hooks/use-vault-auth';

interface MediaCardProps {
  media: any;
  artistId?: string;
  isCover?: boolean;
  index: number;
  onView: (index: number) => void;
}

export function MediaCard({ media, artistId, isCover, index, onView }: MediaCardProps) {
  const db = useFirestore();
  const { isAdmin } = useVaultAuth();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleDelete = () => {
    if (db && artistId) {
      const mediaRef = doc(db, 'artists', artistId, 'albums', media.albumId, 'media', media.id);
      const albumRef = doc(db, 'artists', artistId, 'albums', media.albumId);
      const artistRef = doc(db, 'artists', artistId);
      
      deleteDocumentNonBlocking(mediaRef);
      
      updateDocumentNonBlocking(albumRef, {
        mediaCount: increment(-1),
        updatedAt: new Date().toISOString()
      });

      updateDocumentNonBlocking(artistRef, {
        totalMediaCount: increment(-1),
        updatedAt: new Date().toISOString()
      });
    }
  };

  const handleSetCover = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (db && artistId) {
      const albumRef = doc(db, 'artists', artistId, 'albums', media.albumId);
      updateDocumentNonBlocking(albumRef, { 
        coverMediaId: media.id,
        coverUrl: media.url, 
        updatedAt: new Date().toISOString() 
      });
    }
  };

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (db && artistId) {
      const mediaRef = doc(db, 'artists', artistId, 'albums', media.albumId, 'media', media.id);
      updateDocumentNonBlocking(mediaRef, {
        isFavorite: !media.isFavorite,
        updatedAt: new Date().toISOString()
      });
    }
  };

  const isVideo = media.mediaType === 'video';
  const displayUrl = media.url;

  return (
    <>
      <div className="group relative bg-mwr-card rounded-xl overflow-hidden border border-white/5 hover:border-primary transition-all duration-300 shadow-lg h-fit">
        {/* Favorite Heart Badge */}
        {media.isFavorite && (
          <div className="absolute top-3 left-3 z-20 animate-in zoom-in duration-300">
            <div className="w-7 h-7 rounded-lg bg-red-500/20 backdrop-blur-xl border border-red-500/30 flex items-center justify-center shadow-lg">
              <Heart className="w-3.5 h-3.5 text-red-500 fill-current" />
            </div>
          </div>
        )}

        <div className="w-full relative cursor-pointer" onClick={() => onView(index)}>
          <img 
            src={displayUrl}
            alt={media.filename}
            className="w-full h-auto block transition-transform duration-500 group-hover:scale-[1.02]"
            loading="lazy"
          />
          {isVideo && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
              <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center border border-white/20">
                <Play className="w-6 h-6 text-white ml-0.5 fill-current" />
              </div>
            </div>
          )}
        </div>
        
        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3 pointer-events-none">
          <div className="flex justify-end pointer-events-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button 
                  onClick={(e) => e.stopPropagation()}
                  className="w-8 h-8 rounded-lg bg-white/10 backdrop-blur-xl flex items-center justify-center text-white hover:bg-primary border border-white/10 transition-all shadow-xl"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-black/60 backdrop-blur-2xl border-white/10 text-white rounded-xl p-2 min-w-[160px]">
                <DropdownMenuItem onClick={handleToggleFavorite} className="rounded-lg focus:bg-primary/20 gap-2 cursor-pointer">
                  <Heart className={cn("w-4 h-4", media.isFavorite && "fill-current text-red-500")} />
                  {media.isFavorite ? 'Unfavorite' : 'Mark Favorite'}
                </DropdownMenuItem>

                {isAdmin && artistId && (
                  <>
                    <DropdownMenuItem onClick={handleSetCover} className="rounded-lg focus:bg-primary/20 gap-2 cursor-pointer">
                      <ImageIcon className="w-4 h-4 opacity-60" />
                      Set as Album Cover
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowDeleteDialog(true); }}
                      className="rounded-lg text-destructive focus:bg-destructive/20 gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Asset
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          
          <div className="space-y-2 pointer-events-auto">
            <p className="text-[10px] text-white/70 font-medium truncate mb-1">{media.filename}</p>
            <Button size="sm" variant="outline" className="w-full h-8 gap-2 text-[10px] uppercase tracking-wider font-bold border-white/20 hover:bg-white/10 text-white" onClick={() => onView(index)}>
              <Eye className="w-3 h-3" />
              View Asset
            </Button>
          </div>
        </div>

        {isCover && (
          <div className="absolute top-2 left-2 p-1 bg-primary text-primary-foreground rounded-md shadow-lg z-10">
            <Check className="w-3 h-3" />
          </div>
        )}
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-mwr-card border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this media?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/60">This action cannot be undone and will remove the Base64 data from the vault.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10 text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90 text-white">Delete Asset</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
