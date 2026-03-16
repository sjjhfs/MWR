
"use client";

import { useParams, useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { useVaultStore, Album } from '@/lib/store';
import { AlbumCard } from '@/components/vault/AlbumCard';
import { Button } from '@/components/ui/button';
import { Plus, ArrowLeft } from 'lucide-react';
import { suggestAlbumName } from '@/ai/flows/suggest-album-name-flow';

export default function ArtistDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { artists, albums, addAlbum } = useVaultStore();
  
  const artist = artists.find(a => a.id === id);
  const artistAlbums = albums.filter(a => a.artistId === id);

  if (!artist) {
    return (
      <DashboardLayout>
        <div className="p-12 text-center">Artist not found.</div>
      </DashboardLayout>
    );
  }

  const handleAddAlbum = async () => {
    const name = prompt("Enter album name (or leave empty for AI suggestion):");
    if (name !== null) {
      addAlbum(artist.id, name || "Untitled Album");
    }
  };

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
            <Button 
              onClick={handleAddAlbum}
              className="bg-secondary hover:bg-secondary/90 text-secondary-foreground font-semibold gap-2"
            >
              <Plus className="w-4 h-4" />
              Add New Album
            </Button>
          </div>
        </div>

        {artistAlbums.length === 0 ? (
          <div className="h-[40vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center">
            <h3 className="text-xl font-bold mb-2">Empty Gallery</h3>
            <p className="text-muted-foreground mb-8">This artist doesn&apos;t have any albums yet.</p>
            <Button onClick={handleAddAlbum} variant="outline">Create First Album</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {artistAlbums.map((album) => (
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
