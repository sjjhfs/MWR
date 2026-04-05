
"use client";

import { Trash2, Check, Eye, Maximize2, AlertCircle, Play } from 'lucide-react';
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
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface MediaCardProps {
  media: any;
  artistId?: string; // Optional because Gallery Mode might not pass it directly
  isCover?: boolean;
  index: number;
  onView: (index: number) => void;
}

export function MediaCard({ media, artistId, isCover, index, onView }: MediaCardProps) {
  const db = useFirestore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleDelete = () => {
    if (db && artistId) {
      const mediaRef = doc(db, 'artists', artistId, 'albums', media.albumId, 'media', media.id);
      const albumRef = doc(db, 'artists', artistId, 'albums', media.albumId);
      
      deleteDocumentNonBlocking(mediaRef);
      
      // Update album count and timestamp
      updateDocumentNonBlocking(albumRef, {
        mediaCount: increment(-1),
        updatedAt: new Date().toISOString()
      });
    }
  };

  const handleSetCover = () => {
    if (db && artistId) {
      const albumRef = doc(db, 'artists', artistId, 'albums', media.albumId);
      updateDocumentNonBlocking(albumRef, { 
        coverMediaId: media.id,
        coverUrl: media.url, 
        updatedAt: new Date().toISOString() 
      });
      
      const artistRef = doc(db, 'artists', artistId);
      updateDocumentNonBlocking(artistRef, {
        artistCoverImageUrl: media.url,
        updatedAt: new Date().toISOString()
      });
    }
  };

  const isVideo = media.mediaType === 'video';
  const isTemporary = media.url?.startsWith('blob:');

  return (
    <>
      <div className="group relative aspect-square bg-mwr-card rounded-xl overflow-hidden border border-white/5 hover:border-primary transition-all duration-300">
        {isVideo ? (
          <div className="w-full h-full relative cursor-pointer" onClick={() => !isTemporary && onView(index)}>
            <video 
              src={media.url}
              className={cn("w-full h-full object-cover", isTemporary && "opacity-40 grayscale")}
              preload="metadata"
              muted
              playsInline
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
              <Play className="w-8 h-8 text-white opacity-60 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
        ) : (
          <img 
            src={media.url}
            alt={media.filename}
            className={cn("w-full h-full object-cover cursor-pointer", isTemporary && "opacity-40 grayscale")}
            onClick={() => !isTemporary && onView(index)}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = "https://picsum.photos/seed/broken/800/800";
            }}
          />
        )}
        
        {isTemporary && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <AlertCircle className="w-8 h-8 text-destructive mb-2" />
            <Badge variant="destructive" className="font-bold">Broken Link</Badge>
            <p className="text-[10px] text-white/60 mt-2 font-medium">This was a temporary file and has expired. Please delete and re-upload.</p>
          </div>
        )}

        {/* Hover Overlay */}
        {!isTemporary && (
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3 pointer-events-none">
            <div className="flex justify-end gap-2 pointer-events-auto">
              {artistId && (
                <Button 
                  size="icon" 
                  variant={isCover ? "secondary" : "outline"} 
                  className={cn("h-8 w-8 rounded-lg border-none", isCover ? "bg-primary text-primary-foreground" : "bg-white/10 hover:bg-white/30 text-white")}
                  onClick={(e) => { e.stopPropagation(); handleSetCover(); }}
                  title={isCover ? "Current Album Cover" : "Set as Album Cover"}
                >
                  <Check className="w-4 h-4" />
                </Button>
              )}
              {artistId && (
                <Button 
                  size="icon" 
                  variant="destructive" 
                  className="h-8 w-8 rounded-lg"
                  onClick={(e) => { e.stopPropagation(); setShowDeleteDialog(true); }}
                  title="Delete Media"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
            
            <div className="space-y-2 pointer-events-auto">
              <p className="text-[10px] text-white/70 font-medium truncate mb-1">{media.filename}</p>
              <Button 
                size="sm" 
                variant="outline" 
                className="w-full h-8 gap-2 text-[10px] uppercase tracking-wider font-bold border-white/20 hover:bg-white/10 text-white"
                onClick={(e) => { e.stopPropagation(); onView(index); }}
              >
                <Eye className="w-3 h-3" />
                View Media
              </Button>
            </div>
          </div>
        )}

        {/* Delete only for temporary items */}
        {isTemporary && (
          <div className="absolute top-2 right-2">
            <Button 
              size="icon" 
              variant="destructive" 
              className="h-8 w-8 rounded-lg"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        )}

        {isCover && !isTemporary && (
          <div className="absolute top-2 left-2 p-1 bg-primary text-primary-foreground rounded-md shadow-lg z-10">
            <Check className="w-3 h-3" />
          </div>
        )}

        {isVideo && !isTemporary && (
          <div className="absolute bottom-2 right-2 p-1 bg-black/50 text-white rounded-md backdrop-blur-sm z-10">
            <Maximize2 className="w-3 h-3" />
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-mwr-card border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this media?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/60">
              This item will be permanently removed from the vault.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10 hover:bg-white/10 text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
