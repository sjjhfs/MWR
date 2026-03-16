
"use client";

import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { useVaultStore } from '@/lib/store';
import { ArtistCard } from '@/components/vault/ArtistCard';
import { Plus } from 'lucide-react';

export default function Dashboard() {
  const { artists, albums, addArtist } = useVaultStore();

  const handleAddArtist = () => {
    const name = prompt("Enter artist name:");
    if (name) addArtist(name);
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {artists.length === 0 ? (
          <div 
            onClick={handleAddArtist}
            className="h-[50vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center group cursor-pointer hover:border-primary/30 transition-all"
          >
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Plus className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">No artists found</h3>
            <p className="text-muted-foreground max-w-sm">Start by adding your first artist to the vault.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {artists.map((artist) => (
              <ArtistCard 
                key={artist.id} 
                artist={artist} 
                albumCount={albums.filter(a => a.artistId === artist.id).length}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
