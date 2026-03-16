
"use client";

import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { ArtistCard } from '@/components/vault/ArtistCard';
import { Plus, Loader2 } from 'lucide-react';
import { AddArtistDialog } from '@/components/vault/AddArtistDialog';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';

export default function Dashboard() {
  const db = useFirestore();
  const { user } = useUser();
  
  const artistsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'artists');
  }, [db, user]);

  const { data: artists, isLoading } = useCollection(artistsQuery);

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
      <div className="space-y-8">
        {!artists || artists.length === 0 ? (
          <AddArtistDialog>
            <div 
              className="h-[50vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-3xl p-12 text-center group cursor-pointer hover:border-primary/30 transition-all"
            >
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Plus className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">No artists found</h3>
              <p className="text-muted-foreground max-w-sm">Start by adding your first artist to the vault.</p>
            </div>
          </AddArtistDialog>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {artists.map((artist) => (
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
