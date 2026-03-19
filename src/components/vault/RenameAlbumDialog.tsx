"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';

interface RenameAlbumDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  album: {
    id: string;
    name: string;
    artistId: string;
  };
}

export function RenameAlbumDialog({ open, onOpenChange, album }: RenameAlbumDialogProps) {
  const [name, setName] = useState(album.name);
  const db = useFirestore();

  // Reset name when album changes or dialog opens
  useEffect(() => {
    setName(album.name);
  }, [album.name, open]);

  const handleRename = () => {
    if (name.trim() && name.trim() !== album.name && db) {
      const albumRef = doc(db, 'artists', album.artistId, 'albums', album.id);
      updateDocumentNonBlocking(albumRef, {
        name: name.trim(),
        updatedAt: new Date().toISOString(),
      });
      onOpenChange(false);
    } else if (name.trim() === album.name) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-mwr-card border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold font-headline">Rename Album</DialogTitle>
        </DialogHeader>
        <div className="py-6">
          <label className="text-xs font-bold uppercase tracking-widest text-white/40 mb-2 block">New Album Title</label>
          <Input 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-white/5 border-white/10 h-12 text-lg focus:ring-primary"
            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
            autoFocus
          />
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="hover:bg-white/5">Cancel</Button>
          <Button onClick={handleRename} className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8">
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
