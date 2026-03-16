
"use client";

import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { Progress } from '@/components/ui/progress';
import { HardDrive, Video, Image as ImageIcon } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collectionGroup } from 'firebase/firestore';

export default function StoragePage() {
  const db = useFirestore();
  const { user } = useUser();

  const mediaQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collectionGroup(db, 'media');
  }, [db, user]);

  const { data: allMedia } = useCollection(mediaQuery);

  const totalBytes = allMedia?.reduce((acc, m) => acc + (m.fileSize || 0), 0) || 0;
  const maxBytes = 10 * 1024 * 1024 * 1024; // 10 GB

  const usageGB = (totalBytes / (1024 ** 3)).toFixed(2);
  const maxGB = (maxBytes / (1024 ** 3)).toFixed(0);
  const usagePercent = (totalBytes / maxBytes) * 100;

  const imagesCount = allMedia?.filter(m => m.mediaType === 'image').length || 0;
  const videosCount = allMedia?.filter(m => m.mediaType === 'video').length || 0;

  return (
    <DashboardLayout>
      <div className="max-w-4xl space-y-12">
        <div>
          <h2 className="text-3xl font-headline font-bold mb-2">Vault Storage</h2>
          <p className="text-muted-foreground">Monitor your cloud archive usage and assets.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Total Images</p>
              <h3 className="text-3xl font-bold">{imagesCount}</h3>
            </div>
          </div>
          
          <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center">
              <Video className="w-6 h-6 text-secondary" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Total Videos</p>
              <h3 className="text-3xl font-bold">{videosCount}</h3>
            </div>
          </div>

          <div className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
              <HardDrive className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Archive Capacity</p>
              <h3 className="text-3xl font-bold">{maxGB} GB</h3>
            </div>
          </div>
        </div>

        <div className="bg-mwr-card p-10 rounded-3xl border border-white/5 space-y-8">
          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <h4 className="text-xl font-bold">Storage Allocation</h4>
              <p className="text-muted-foreground font-medium">{usageGB} GB of {maxGB} GB used</p>
            </div>
            <Progress value={usagePercent} className="h-4 bg-white/5" />
          </div>

          <div className="grid grid-cols-2 gap-8 pt-4 border-t border-white/5">
            <div>
              <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Status</p>
              <p className="text-green-400 font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-400" />
                Optimal Performance
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Last Sync</p>
              <p className="text-white/80 font-medium">Just now (Real-time active)</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
