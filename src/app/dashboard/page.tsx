
"use client";

import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { useVaultStore } from '@/lib/store';
import { ArtistCard } from '@/components/vault/ArtistCard';

export default function Dashboard() {
  const { artists, albums } = useVaultStore();

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-headline font-bold mb-2">Gallery</h2>
          <p className="text-muted-foreground">Manage and organize your creative archives.</p>
        </div>

        {artists.length === 0 ? (
          <div className="h-[50vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold mb-2">No artists found</h3>
            <p className="text-muted-foreground max-w-sm mb-8">Start by adding your first artist to the vault.</p>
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

import { Plus } from 'lucide-react';
