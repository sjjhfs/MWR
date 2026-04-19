
'use client';

import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { Progress } from '@/components/ui/progress';
import { HardDrive, Video, Image as ImageIcon, AlertCircle, RefreshCcw, Loader2, Database, Zap } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collectionGroup, query, orderBy } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';

export default function StoragePage() {
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const mediaQuery = useMemoFirebase(() => {
    if (!db || isUserLoading || !user?.uid) return null;
    return query(collectionGroup(db, 'media'), orderBy('createdAt', 'desc'));
  }, [db, user?.uid, isUserLoading]);

  const { data: allMedia, isLoading, error } = useCollection(mediaQuery);

  const isQuotaExceeded = (error as any)?.code === 'resource-exhausted';

  const handleRefresh = () => {
    setIsRefreshing(true);
    window.location.reload();
  };

  // Estimate document size (approximating overhead + base64 string length)
  const totalBytes = allMedia?.reduce((acc, m) => acc + (m.fileSize || 0) + 1024, 0) || 0;
  const maxBytes = 1 * 1024 * 1024 * 1024; // 1 GB (Approximate Firestore Free Tier capacity for docs)

  const usageMB = (totalBytes / (1024 ** 2)).toFixed(2);
  const maxMB = (maxBytes / (1024 ** 2)).toFixed(0);
  const usagePercent = Math.min((totalBytes / maxBytes) * 100, 100);

  const imagesCount = allMedia?.filter(m => m.mediaType === 'image').length || 0;
  const videosCount = allMedia?.filter(m => m.mediaType === 'video').length || 0;

  return (
    <DashboardLayout>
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

        {isQuotaExceeded && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-white rounded-3xl p-6">
            <AlertCircle className="h-5 w-5" />
            <AlertTitle className="text-lg font-bold mb-1">Firestore Quota Reached</AlertTitle>
            <AlertDescription className="text-white/70">
              The free tier document write limit for today has been reached. Archive functions are temporarily locked.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Archived Images</p>
              <h3 className="text-3xl font-bold text-white">{isLoading ? '...' : imagesCount}</h3>
            </div>
          </div>
          
          <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center">
              <Video className="w-6 h-6 text-secondary" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Compressed Clips</p>
              <h3 className="text-3xl font-bold text-white">{isLoading ? '...' : videosCount}</h3>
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

        <section className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Zap className="w-24 h-24 text-primary" />
          </div>
          <div className="flex items-center justify-between relative z-10">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge className="bg-primary/20 text-primary border-none text-[10px] uppercase font-bold tracking-widest">Base64 Mode Active</Badge>
                <h4 className="text-xl font-bold text-white">Direct-to-Database Engine</h4>
              </div>
              <p className="text-sm text-muted-foreground">Assets are optimized locally and stored directly in your document database for instant access.</p>
            </div>
          </div>
          <div className="flex items-center gap-4 pt-4 border-t border-white/5 relative z-10">
            <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl border border-white/5">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-bold text-white/60 uppercase tracking-widest">Status: Local Optimization Active</span>
            </div>
            <p className="text-[10px] text-muted-foreground max-w-[200px]">
              Every upload triggers a compression cycle to stay under 1MB.
            </p>
          </div>
        </section>

        <div className="bg-mwr-card p-10 rounded-3xl border border-white/5 space-y-8 shadow-2xl">
          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <h4 className="text-xl font-bold text-white">Database Saturation</h4>
              <p className="text-muted-foreground font-medium">
                {isLoading ? 'Scanning...' : `${usageMB} MB of ~${maxMB} MB Estimated Capacity`}
              </p>
            </div>
            <Progress value={usagePercent} className="h-4 bg-white/5" />
          </div>

          <div className="grid grid-cols-2 gap-8 pt-4 border-t border-white/5">
            <div>
              <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Vault Health</p>
              <p className={cn("font-bold flex items-center gap-2", usagePercent > 90 ? "text-amber-500" : "text-green-400")}>
                <span className={cn("w-2 h-2 rounded-full", usagePercent > 90 ? "bg-amber-500" : "bg-green-400 animate-pulse")} />
                {usagePercent > 90 ? 'Saturation High' : 'Optimized'}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Storage Strategy</p>
              <p className="text-white/80 font-medium">
                Aggressive Base64 Compression
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
