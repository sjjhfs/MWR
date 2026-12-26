'use client';

import { Image as ImageIcon, AlertCircle, RefreshCcw, Loader2, Database } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { query, collection } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useState, useMemo } from 'react';

export default function StoragePage() {
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const artistsQuery = useMemoFirebase(() => {
    if (!db || isUserLoading || !user?.uid) return null;
    return query(collection(db, 'artists'));
  }, [db, user?.uid, isUserLoading]);

  const { data: artists, isLoading: isArtistsLoading, error: artistsError } = useCollection(artistsQuery);

  const isQuotaExceeded = (artistsError as any)?.code === 'resource-exhausted';
  const isPermissionDenied = (artistsError as any)?.code === 'permission-denied';

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.location.reload();
  };

  const totalArchivedImages = useMemo(() => {
    if (!artists) return 0;
    return artists.reduce((acc, artist) => acc + (Number(artist.totalMediaCount) || 0), 0);
  }, [artists]);

  return (
    <div className="max-w-4xl space-y-12">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-headline font-bold mb-2 text-white">Vault Analytics</h2>
          <p className="text-muted-foreground">Monitoring Firestore Base64 capacity and document distribution.</p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          disabled={isRefreshing}
          className="border-white/10 text-xs gap-2 hover:bg-white/5"
          onClick={handleRefresh}
        >
          {isRefreshing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCcw className="w-3 h-3" />}
          {isRefreshing ? 'Refreshing...' : 'Scan Database'}
        </Button>
      </div>

      {(isQuotaExceeded || isPermissionDenied || artistsError) && (
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-white rounded-3xl p-6">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle className="text-lg font-bold mb-1">
            {isQuotaExceeded ? "Firestore Quota Reached" : isPermissionDenied ? "Access Denied" : "Registry Connection Failed"}
          </AlertTitle>
          <AlertDescription className="text-white/70">
            {isQuotaExceeded 
              ? "The free tier document write limit for today has been reached. Archive functions are temporarily locked." 
              : isPermissionDenied 
              ? "Your current account does not have permission to scan the archive registries." 
              : "An error occurred while connecting to the archive database."}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <ImageIcon className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="text-muted-foreground text-sm">Archived Images</p>
            <h3 className="text-3xl font-bold text-white min-h-[36px] flex items-center">
              {isArtistsLoading || (artists === null && !artistsError) ? <Loader2 className="w-6 h-6 animate-spin text-primary" /> : totalArchivedImages}
            </h3>
          </div>
        </div>

        <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
            <Database className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-muted-foreground text-sm">Vault Type</p>
            <h3 className="text-3xl font-bold text-white">Firestore</h3>
          </div>
        </div>
      </div>
    </div>
  );
}
