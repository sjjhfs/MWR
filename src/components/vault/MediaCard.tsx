
"use client";

import { Trash2, Check, Eye, Maximize2, AlertCircle } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface MediaCardProps {
  media: any;
  artistId: string;
  isCover?: boolean;
}

export function MediaCard({ media, artistId, isCover }: MediaCardProps) {
  const db = useFirestore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);

  const handleDelete = () => {
    if (db) {
      const mediaRef = doc(db, 'artists', artistId, 'albums', media.albumId, 'media', media.id);
      deleteDocumentNonBlocking(mediaRef);
    }
  };

  const handleSetCover = () => {
    if (db) {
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
        <img 
          src={media.url}
          alt={media.filename}
          className={cn("w-full h-full object-cover", isTemporary && "opacity-40 grayscale")}
          onError={(e) => {
            e.currentTarget.src = "https://picsum.photos/seed/broken/800/800";
          }}
        />
        
        {isTemporary && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <AlertCircle className="w-8 h-8 text-destructive mb-2" />
            <Badge variant="destructive" className="font-bold">Broken Link</Badge>
            <p className="text-[10px] text-white/60 mt-2 font-medium">This was a temporary file and has expired. Please delete and re-upload.</p>
          </div>
        )}

        {/* Hover Overlay */}
        {!isTemporary && (
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3">
            <div className="flex justify-end gap-2">
              <Button 
                size="icon" 
                variant={isCover ? "secondary" : "outline"} 
                className={cn("h-8 w-8 rounded-lg border-none", isCover ? "bg-primary text-primary-foreground" : "bg-white/10 hover:bg-white/30 text-white")}
                onClick={handleSetCover}
                title={isCover ? "Current Album Cover" : "Set as Album Cover"}
              >
                <Check className="w-4 h-4" />
              </Button>
              <Button 
                size="icon" 
                variant="destructive" 
                className="h-8 w-8 rounded-lg"
                onClick={() => setShowDeleteDialog(true)}
                title="Delete Media"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-2">
              <p className="text-[10px] text-white/70 font-medium truncate mb-1">{media.filename}</p>
              <Button 
                size="sm" 
                variant="outline" 
                className="w-full h-8 gap-2 text-[10px] uppercase tracking-wider font-bold border-white/20 hover:bg-white/10 text-white"
                onClick={() => setShowViewDialog(true)}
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
          <div className="absolute top-2 left-2 p-1 bg-primary text-primary-foreground rounded-md shadow-lg">
            <Check className="w-3 h-3" />
          </div>
        )}

        {isVideo && !showViewDialog && !isTemporary && (
          <div className="absolute bottom-2 right-2 p-1 bg-black/50 text-white rounded-md backdrop-blur-sm">
            <Maximize2 className="w-3 h-3" />
          </div>
        )}
      </div>

      {/* View Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-black/95 border-white/10 overflow-hidden flex flex-col">
          <DialogHeader className="p-4 border-b border-white/10 flex-row items-center justify-between space-y-0">
            <DialogTitle className="text-white text-lg font-bold truncate pr-8">
              {media.filename}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 relative flex items-center justify-center p-4">
            {isVideo ? (
              <video 
                src={media.url} 
                controls 
                autoPlay 
                className="max-w-full max-h-[75vh] rounded-lg shadow-2xl"
              />
            ) : (
              <div className="relative w-full h-full min-h-[60vh] flex items-center justify-center">
                <img 
                  src={media.url} 
                  alt={media.filename} 
                  className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-2xl"
                  onError={(e) => {
                    e.currentTarget.src = "https://picsum.photos/seed/broken/1200/800";
                  }}
                />
              </div>
            )}
          </div>
          <div className="p-4 border-t border-white/10 bg-white/5 flex justify-between items-center">
            <div className="text-xs text-white/50 space-x-4">
              <span>Added: {new Date(media.createdAt).toLocaleDateString()}</span>
              <span>Size: {(media.fileSize / (1024 * 1024)).toFixed(2)} MB</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setShowViewDialog(false)} className="text-white hover:bg-white/10">
              Close Viewer
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
