"use client";

import { ArtistCard } from '@/components/vault/ArtistCard';
import { Plus, Loader2, AlertCircle } from 'lucide-react';
import { AddArtistDialog } from '@/components/vault/AddArtistDialog';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { useSearchParams } from 'next/navigation';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useEffect } from 'react';

export default function Dashboard() {
  const db = useFirestore();
  const { user } = useUser();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get('q')?.toLowerCase() || '';
  
  // Artist View Data - Sorted from oldest to newest (ascending)
  const artistsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, 'artists'), orderBy('createdAt', 'asc'));
  }, [db, user]);

  const { data: artists, isLoading: isArtistsLoading, error: artistsError } = useCollection(artistsQuery);

  // ISOLATED ELEMENT-BASED SCROLL RESTORATION
  useEffect(() => {
    // Initial mount: ensure isolation by defaulting to top if no specific registry restoration is found
    const lastId = sessionStorage.getItem('vault_scroll_registry_id');
    const lastTop = sessionStorage.getItem('vault_scroll_registry_top');
    
    if (!lastId || !lastTop) {
      window.scrollTo(0, 0);
    }

    if (!isArtistsLoading && artists && artists.length > 0) {
      if (lastId && lastTop) {
        const timer = setTimeout(() => {
          const element = document.querySelector(`[data-card-id="${lastId}"]`);
          if (element) {
            const rect = element.getBoundingClientRect();
            const currentTop = rect.top;
            const savedTop = parseFloat(lastTop);
            const diff = currentTop - savedTop;
            
            window.scrollTo({
              top: window.scrollY + diff,
              behavior: 'instant'
            });

            // Clear the restoration request to prevent repeated firing
            sessionStorage.removeItem('vault_scroll_registry_id');
            sessionStorage.removeItem('vault_scroll_registry_top');
          }
        }, 100);
        return () => clearTimeout(timer);
      }
    }
  }, [artists, isArtistsLoading]);

  const isQuotaExceeded = (artistsError as any)?.code === 'resource-exhausted';

  // Filtering
  const filteredArtists = artists?.filter(artist => 
    artist.name.toLowerCase().includes(searchQuery)
  );

  return (
    <div className="space-y-4 md:space-y-8">
      {isQuotaExceeded && (
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-white rounded-2xl md:rounded-3xl p-4 md:p-6 mb-4 md:mb-8">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle className="text-base md:text-lg font-bold mb-1">Daily Limit Reached</AlertTitle>
          <AlertDescription className="text-white/70 text-xs md:text-sm">
            The daily free tier limit for Firestore has been reached. Some artists may not appear until the quota resets.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col space-y-1">
        <h2 className="text-xl md:text-2xl font-headline font-bold text-white tracking-tight">Artist Registry</h2>
      </div>

      {isArtistsLoading || artists === null ? (
        <div className="h-[50vh] flex items-center justify-center">
          <div className="relative">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        </div>
      ) : artists.length === 0 ? (
        <AddArtistDialog>
          <div 
            className="min-h-[40vh] md:h-[50vh] flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-2xl md:rounded-3xl p-6 md:p-12 text-center group cursor-pointer hover:border-primary/30 transition-all"
          >
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/5 flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform">
              <Plus className="w-6 h-6 md:w-8 md:h-8 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <h3 className="text-lg md:text-xl font-bold mb-2 group-hover:text-primary transition-colors text-white">No artists found</h3>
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
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
          {filteredArtists?.map((artist) => (
            <ArtistCard 
              key={artist.id} 
              artist={artist} 
            />
          ))}
        </div>
      )}
    </div>
  );
}
