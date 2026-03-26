"use client";

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { AlbumCard } from '@/components/vault/AlbumCard';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft, Loader2, SearchX } from 'lucide-react';
import { AddAlbumDialog } from '@/components/vault/AddAlbumDialog';
import { useDoc, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, collection } from 'firebase/firestore';

export default function ArtistDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const db = useFirestore();
  
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';

  const artistRef = useMemoFirebase(() => {
    if (!db || !id) return null;
    return doc(db, 'artists', id as string);
  }, [db, id]);

  const albumsQuery = useMemoFirebase(() => {
    if (!db || !id) return null;
    return collection(db, 'artists', id as string, 'albums');
  }, [db, id]);

  const { data: artist, isLoading: isArtistLoading } = useDoc(artistRef);
  const { data: albums, isLoading: isAlbumsLoading } = useCollection(albumsQuery);

  const filteredAlbums = albums?.filter(album => 
    album.name.toLowerCase().includes(searchQuery)
  );

  if (isArtistLoading) {
    return (
      <DashboardLayout>
        <div className="h-[50vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!artist) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center">Artist not found.</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            onClick={() => router.back()}
            className="w-10 h-10 p-0 rounded-full hover:bg-white/5"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-4xl font-headline font-bold text-white tracking-tight">{artist.name}</h1>
            <p className="text-muted-foreground">Select an album to manage media.</p>
          </div>
          <div className="ml-auto">
            <AddAlbumDialog artistId={artist.id} artistName={artist.name}>
              <Button 
                className="bg-secondary hover:bg-secondary/90 text-secondary-foreground font-semibold gap-2"
              >
                <Plus className="w-4 h-4" />
                Add New Album
              </Button>
            </AddAlbumDialog>
          </div>
        </div>

        {isAlbumsLoading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : !albums || albums.length === 0 ? (
          <div className="h-[40vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center">
            <h3 className="text-xl font-bold mb-2">Empty Gallery</h3>
            <p className="text-muted-foreground mb-8">This artist doesn&apos;t have any albums yet.</p>
            <AddAlbumDialog artistId={artist.id} artistName={artist.name}>
              <Button variant="outline">Create First Album</Button>
            </AddAlbumDialog>
          </div>
        ) : filteredAlbums && filteredAlbums.length === 0 ? (
          <div className="h-[40vh] flex flex-col items-center justify-center text-center">
            <SearchX className="w-12 h-12 text-white/10 mb-4" />
            <p className="text-muted-foreground mb-4">No albums matching "{searchQuery}"</p>
            <Button 
              variant="link"
              onClick={() => {
                const params = new URLSearchParams(searchParams);
                params.delete('q');
                router.replace(`${window.location.pathname}?${params.toString()}`);
              }}
              className="text-primary font-bold uppercase tracking-widest text-xs"
            >
              Clear Filter
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredAlbums?.map((album) => (
              <AlbumCard 
                key={album.id} 
                album={album} 
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}