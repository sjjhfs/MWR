"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';

interface AddAlbumDialogProps {
  artistId: string;
  artistName: string;
  children: React.ReactNode;
}

export function AddAlbumDialog({ artistId, artistName, children }: AddAlbumDialogProps) {
  const [name, setName] = useState('');
  const [open, setOpen] = useState(false);
  const db = useFirestore();

  const handleAdd = () => {
    if (name.trim() && db) {
      const id = Math.random().toString(36).substr(2, 9);
      const albumRef = doc(db, 'artists', artistId, 'albums', id);
      setDocumentNonBlocking(albumRef, {
        id,
        artistId,
        name: name.trim(),
        mediaCount: 0, // Initialize count to ensure real-time incrementing works immediately
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setName('');
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="bg-mwr-card border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold font-headline">New Album for {artistName}</DialogTitle>
        </DialogHeader>
        <div className="py-6">
          <label className="text-xs font-bold uppercase tracking-widest text-white/40 mb-2 block">Album Title</label>
          <Input 
            placeholder="e.g. Midnight Session" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-white/5 border-white/10 h-12 text-lg focus:ring-primary"
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            autoFocus
          />
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)} className="hover:bg-white/5">Cancel</Button>
          <Button onClick={handleAdd} className="bg-secondary hover:bg-secondary/90 text-secondary-foreground font-bold px-8">
            Create Album
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}