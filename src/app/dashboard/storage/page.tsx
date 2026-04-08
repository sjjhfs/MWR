
'use client';

import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { Progress } from '@/components/ui/progress';
import { HardDrive, Video, Image as ImageIcon, AlertCircle, RefreshCcw, Loader2 } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collectionGroup, query, orderBy } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { useState } from 'react';

export default function StoragePage() {
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Hardened query initialization: Wait until user session is definitively loaded
  const mediaQuery = useMemoFirebase(() => {
    // CRITICAL: Ensure we have a valid database and a definitively logged-in user with a UID
    // to satisfy security rules before the query fires.
    if (!db || isUserLoading || !user?.uid) return null;
    // Added orderBy to match common indexed queries if necessary
    return query(collectionGroup(db, 'media'), orderBy('createdAt', 'desc'));
  }, [db, user?.uid, isUserLoading]);

  const { data: allMedia, isLoading, error } = useCollection(mediaQuery);

  const isQuotaExceeded = (error as any)?.code === 'resource-exhausted';
  // Check for permission errors specifically to show a graceful "syncing" state instead of a crash
  const isPermissionDenied = error?.message?.toLowerCase().includes('permission') || error?.message?.toLowerCase().includes('insufficient');

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.location.reload();
  };

  const totalBytes = allMedia?.reduce((acc, m) => acc + (m.fileSize || 0), 0) || 0;
  const maxBytes = 10 * 1024 * 1024 * 1024; // 10 GB

  const usageGB = (totalBytes / (1024 ** 3)).toFixed(2);
  const maxGB = (maxBytes / (1024 ** 3)).toFixed(0);
  const usagePercent = Math.min((totalBytes / maxBytes) * 100, 100);

  const imagesCount = allMedia?.filter(m => m.mediaType === 'image').length || 0;
  const videosCount = allMedia?.filter(m => m.mediaType === 'video').length || 0;

  return (
    <DashboardLayout>
      <div className="max-w-4xl space-y-12">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-3xl font-headline font-bold mb-2 text-white">Vault Storage</h2>
            <p className="text-muted-foreground">Monitor your cloud archive usage and assets.</p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            disabled={isRefreshing}
            className="border-white/10 text-xs gap-2 hover:bg-white/5"
            onClick={handleRefresh}
          >
            {isRefreshing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCcw className="w-3 h-3" />}
            {isRefreshing ? 'Refreshing...' : 'Refresh Stats'}
          </Button>
        </div>

        {isPermissionDenied && !isQuotaExceeded && (
          <Alert className="bg-amber-500/10 border-amber-500/20 text-white rounded-3xl p-6">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            <AlertTitle className="text-lg font-bold mb-1">Finalizing Sync</AlertTitle>
            <AlertDescription className="text-white/70">
              Your session is currently initializing. Storage statistics will be available shortly.
            </AlertDescription>
          </Alert>
        )}

        {isQuotaExceeded && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-white rounded-3xl p-6">
            <AlertCircle className="h-5 w-5" />
            <AlertTitle className="text-lg font-bold mb-1">Daily Limit Reached</AlertTitle>
            <AlertDescription className="text-white/70">
              The daily free tier limit for Firestore has been reached. Real-time stats are currently paused.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Total Images</p>
              <h3 className="text-3xl font-bold text-white">{isLoading ? '...' : imagesCount}</h3>
            </div>
          </div>
          
          <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center">
              <Video className="w-6 h-6 text-secondary" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Total Videos</p>
              <h3 className="text-3xl font-bold text-white">{isLoading ? '...' : videosCount}</h3>
            </div>
          </div>

          <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
              <HardDrive className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Archive Capacity</p>
              <h3 className="text-3xl font-bold text-white">{maxGB} GB</h3>
            </div>
          </div>
        </div>

        <div className="bg-mwr-card p-10 rounded-3xl border border-white/5 space-y-8 shadow-2xl">
          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <h4 className="text-xl font-bold text-white">Storage Allocation</h4>
              <p className="text-muted-foreground font-medium">
                {isLoading ? 'Calculating...' : (isPermissionDenied || isQuotaExceeded) ? 'Synchronizing...' : `${usageGB} GB of ${maxGB} GB used`}
              </p>
            </div>
            <Progress value={usagePercent} className="h-4 bg-white/5" />
          </div>

          <div className="grid grid-cols-2 gap-8 pt-4 border-t border-white/5">
            <div>
              <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Status</p>
              <p className={cn("font-bold flex items-center gap-2", isQuotaExceeded || isPermissionDenied ? "text-amber-500" : "text-green-400")}>
                <span className={cn("w-2 h-2 rounded-full", isQuotaExceeded || isPermissionDenied ? "bg-amber-500" : "bg-green-400 animate-pulse")} />
                {isQuotaExceeded ? 'Quota Limited' : isPermissionDenied ? 'Initializing' : 'Vault Healthy'}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Sync Engine</p>
              <p className="text-white/80 font-medium">
                {isLoading ? 'Connecting...' : 'Real-time Live'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
