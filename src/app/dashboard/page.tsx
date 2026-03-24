"use client";

import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { ArtistCard } from '@/components/vault/ArtistCard';
import { Plus, Loader2 } from 'lucide-react';
import { AddArtistDialog } from '@/components/vault/AddArtistDialog';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { useSearchParams } from 'next/navigation';

export default function Dashboard() {
  const db = useFirestore();
  const { user } = useUser();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';
  
  const artistsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'artists');
  }, [db, user]);

  const { data: artists, isLoading } = useCollection(artistsQuery);

  const filteredArtists = artists?.filter(artist => 
    artist.name.toLowerCase().includes(searchQuery)
  );

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="h-[50vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 md:space-y-8">
        {!artists || artists.length === 0 ? (
          <AddArtistDialog>
            <div 
              className="min-h-[40vh] md:h-[50vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-6 md:p-12 text-center group cursor-pointer hover:border-primary/30 transition-all"
            >
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/5 flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform">
                <Plus className="w-6 h-6 md:w-8 md:h-8 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <h3 className="text-lg md:text-xl font-bold mb-2 group-hover:text-primary transition-colors">No artists found</h3>
              <p className="text-sm text-muted-foreground max-w-sm">Start by adding your first artist to the vault.</p>
            </div>
          </AddArtistDialog>
        ) : filteredArtists && filteredArtists.length === 0 ? (
          <div className="h-[50vh] flex flex-col items-center justify-center text-center">
            <p className="text-muted-foreground mb-4">No artists matching "{searchQuery}"</p>
            <button 
              onClick={() => window.history.replaceState(null, '', '/dashboard')}
              className="text-primary hover:underline text-sm font-bold uppercase tracking-widest"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
            {filteredArtists?.map((artist) => (
              <ArtistCard 
                key={artist.id} 
                artist={artist} 
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
