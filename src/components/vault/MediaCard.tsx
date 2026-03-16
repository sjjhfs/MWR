
"use client";

import Image from 'next/image';
import { Trash2, Image as ImageIcon, Check } from 'lucide-react';
import { Media, useVaultStore } from '@/lib/store';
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

interface MediaCardProps {
  media: Media;
  isCover?: boolean;
}

export function MediaCard({ media, isCover }: MediaCardProps) {
  const { deleteMedia, setAlbumThumbnail } = useVaultStore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  return (
    <>
      <div className="group relative aspect-square bg-mwr-card rounded-xl overflow-hidden border border-white/5 hover:border-primary transition-all duration-300">
        <Image 
          src={media.url}
          alt={media.name}
          fill
          loading="lazy"
          className="object-cover"
          data-ai-hint="artist media"
        />
        
        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-3">
          <div className="flex justify-end gap-2">
            <Button 
              size="icon" 
              variant="destructive" 
              className="h-8 w-8 rounded-lg"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="space-y-2">
            <p className="text-xs text-white font-medium truncate">{media.name}</p>
            <Button 
              size="sm" 
              variant={isCover ? "secondary" : "outline"} 
              className={cn("w-full h-8 gap-2 text-[10px] uppercase tracking-wider font-bold", isCover ? "bg-primary text-primary-foreground border-transparent" : "border-white/20 hover:bg-white/10")}
              onClick={() => setAlbumThumbnail(media.albumId, media.url)}
            >
              {isCover ? <Check className="w-3 h-3" /> : null}
              {isCover ? "Album Cover" : "Set as Cover"}
            </Button>
          </div>
        </div>

        {isCover && (
          <div className="absolute top-2 left-2 p-1 bg-primary text-primary-foreground rounded-md shadow-lg">
            <Check className="w-3 h-3" />
          </div>
        )}
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-mwr-card border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this media?</AlertDialogTitle>
            <AlertDialogDescription>
              This item will be permanently removed from the vault.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteMedia(media.id)}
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
