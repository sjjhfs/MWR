"use client";

import { AppSidebar } from './Sidebar';
import { Search, Plus, Lock, Loader2, RefreshCw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { AddArtistDialog } from './AddArtistDialog';
import { useUser, useFirestore } from '@/firebase';
import { collection, getDocs, doc, query, where, getDoc } from 'firebase/firestore';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

function AuroraBackground() {
  return (
    <div className="aurora-container pointer-events-none">
      <div className="aurora-blob aurora-1" />
      <div className="aurora-blob aurora-2" />
      <div className="aurora-blob aurora-3" />
    </div>
  );
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, logout } = useVaultAuth();
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (isAuthenticated === false) {
      router.replace('/');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    const handler = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      if (search) {
        params.set('q', search);
      } else {
        params.delete('q');
      }
      router.replace(`${pathname}?${params.toString()}`);
    }, 300);

    return () => clearTimeout(handler);
  }, [search, pathname, router, searchParams]);

  const handleContextualRecount = async () => {
    if (!db) return;
    setIsSyncing(true);
    
    try {
      const pathSegments = pathname.split('/');
      const artistIdFromPath = pathSegments.find((s, i) => pathSegments[i-1] === 'artists');
      const artistIdFromQuery = searchParams.get('artistId');
      const targetArtistId = artistIdFromPath || artistIdFromQuery;
      
      let targetArtists: string[] = [];

      if (targetArtistId) {
        targetArtists = [targetArtistId];
      } else {
        const artistsSnap = await getDocs(collection(db, 'artists'));
        targetArtists = artistsSnap.docs.map(d => d.id);
      }

      let reconciledAlbums = 0;

      await Promise.all(targetArtists.map(async (artistId) => {
        const albumsSnap = await getDocs(collection(db, 'artists', artistId, 'albums'));
        let artistTotalAccumulator = 0;

        for (const albumDoc of albumsSnap.docs) {
          const albumId = albumDoc.id;
          const mediaSnap = await getDocs(collection(db, 'artists', artistId, 'albums', albumId, 'media'));
          
          const verifiedCount = mediaSnap.size;
          artistTotalAccumulator += verifiedCount;

          updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', albumId), {
            mediaCount: verifiedCount,
            updatedAt: new Date().toISOString()
          });
          reconciledAlbums++;
        }

        updateDocumentNonBlocking(doc(db, 'artists', artistId), {
          totalMediaCount: artistTotalAccumulator,
          updatedAt: new Date().toISOString()
        });
      }));

      toast({
        title: "Recount Complete",
        description: `Verified totals for ${reconciledAlbums} segments.`,
      });
    } catch (err) {
      console.error("Recount Error:", err);
      toast({
        variant: "destructive",
        title: "Recount Failed",
        description: "Reconciliation error occurred.",
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const isSyncingAuth = isAuthenticated === null || (isAuthenticated === true && (isUserLoading || !user));

  if (isSyncingAuth) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050505]">
        <AuroraBackground />
        <div className="flex flex-col items-center gap-6 relative z-10">
          <div className="relative">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-primary rounded-full animate-ping" />
            </div>
          </div>
          <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest animate-pulse">Initializing Secure Environment</p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full text-foreground relative overflow-hidden">
        <AuroraBackground />
        
        <AppSidebar />
        
        <SidebarInset className="flex-1 flex flex-col bg-transparent min-w-0">
          <header className="h-20 flex items-center justify-between px-8 sticky top-0 z-40 gap-4 mt-4 mx-4 mb-2 rounded-2xl glass shadow-lg">
            {/* Left Section: Nav & Search */}
            <div className="flex items-center gap-6 flex-1 max-w-xl">
              <SidebarTrigger className="shrink-0 text-white/60 hover:text-white" />
              
              <div className="relative w-full max-w-sm group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20 group-focus-within:text-primary transition-colors duration-300" />
                <Input 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Scan archive registry..." 
                  className="pl-12 bg-white/5 border-white/5 focus:bg-white/10 focus:border-primary/20 transition-all h-11 text-sm rounded-xl text-white placeholder:text-white/20"
                />
              </div>
            </div>

            {/* Right Section: Actions */}
            <div className="flex items-center gap-3">
              {/* Refresh Sync */}
              <Button 
                variant="ghost" 
                size="icon"
                onClick={handleContextualRecount}
                disabled={isSyncing}
                className="w-11 h-11 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-white/60 hover:text-white"
              >
                <RefreshCw className={cn("w-4 h-4", isSyncing && "animate-spin")} />
              </Button>

              {/* Expanding Add Artist Button */}
              <AddArtistDialog>
                <div className="flex items-center justify-center h-11 px-0 hover:px-5 group transition-all duration-500 ease-out bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl shadow-lg shadow-primary/20 cursor-pointer overflow-hidden min-w-[44px]">
                  <Plus className="w-5 h-5 shrink-0" />
                  <span className="max-w-0 group-hover:max-w-[100px] opacity-0 group-hover:opacity-100 group-hover:ml-2 transition-all duration-500 whitespace-nowrap text-sm">
                    Add Artist
                  </span>
                </div>
              </AddArtistDialog>
              
              {/* Lock Session */}
              <Button 
                variant="ghost" 
                size="icon"
                onClick={logout}
                className="w-11 h-11 rounded-xl bg-white/5 border border-white/5 hover:bg-destructive/10 hover:border-destructive/20 text-white/60 hover:text-destructive transition-all"
                title="Lock Vault"
              >
                <Lock className="w-4 h-4" />
              </Button>
            </div>
          </header>

          <main className="p-8 flex-1 relative z-10">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
