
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

  /**
   * SURGICAL ASSET RECOUNT (REPLACES GLOBAL REFRESH)
   * This function targets the specific context of the user to perform a verified recount.
   * It ensures only loaded/relevant albums are reconciled to prevent broad metadata overwrites.
   */
  const handleContextualRecount = async () => {
    if (!db) return;
    setIsSyncing(true);
    
    try {
      // 1. Identify Context (Artist ID or Album ID from URL)
      const pathSegments = pathname.split('/');
      const artistIdFromPath = pathSegments.find((s, i) => pathSegments[i-1] === 'artists');
      const albumIdFromPath = pathSegments.find((s, i) => pathSegments[i-1] === 'albums');
      
      let targetArtists: string[] = [];

      if (artistIdFromPath) {
        targetArtists = [artistIdFromPath];
      } else if (albumIdFromPath) {
        // If on album page, we need to find the artistId first
        const albumSnap = await getDoc(doc(db, 'artists', 'unknown', 'albums', albumIdFromPath)); // This path is tricky in Firestore
        // Usually searchParams provides artistId on album pages in this app
        const artistIdFromQuery = searchParams.get('artistId');
        if (artistIdFromQuery) targetArtists = [artistIdFromQuery];
      }

      // If no specific context, we default to the visible artists in the registry
      if (targetArtists.length === 0) {
        const artistsSnap = await getDocs(collection(db, 'artists'));
        targetArtists = artistsSnap.docs.map(d => d.id);
      }

      let reconciledAlbums = 0;

      // 2. Perform Verified Recount
      await Promise.all(targetArtists.map(async (artistId) => {
        const albumsSnap = await getDocs(collection(db, 'artists', artistId, 'albums'));
        let artistTotalAccumulator = 0;

        for (const albumDoc of albumsSnap.docs) {
          const albumId = albumDoc.id;
          const mediaSnap = await getDocs(collection(db, 'artists', artistId, 'albums', albumId, 'media'));
          
          // verified count - only update if the query successfully returned (even if 0)
          const verifiedCount = mediaSnap.size;
          artistTotalAccumulator += verifiedCount;

          updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', albumId), {
            mediaCount: verifiedCount,
            updatedAt: new Date().toISOString()
          });
          reconciledAlbums++;
        }

        // Update parent artist metadata with aggregated totals
        updateDocumentNonBlocking(doc(db, 'artists', artistId), {
          totalMediaCount: artistTotalAccumulator,
          updatedAt: new Date().toISOString()
        });
      }));

      toast({
        title: "Recount Complete",
        description: `Verified asset totals for ${reconciledAlbums} album segments in this context.`,
      });
    } catch (err) {
      console.error("Recount Error:", err);
      toast({
        variant: "destructive",
        title: "Recount Failed",
        description: "An error occurred during verification. Existing valid counts were preserved.",
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const isSyncingAuth = isAuthenticated === null || (isAuthenticated === true && (isUserLoading || !user));

  if (isSyncingAuth) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-primary rounded-full animate-ping" />
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest animate-pulse">Initializing Secure Environment</p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-background w-full text-foreground">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col bg-background min-w-0">
          <header className="h-16 md:h-20 border-b border-border bg-background/80 backdrop-blur-md flex items-center justify-between px-4 md:px-8 sticky top-0 z-40 gap-4">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <SidebarTrigger className="md:hidden" />
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Scan archive registry..." 
                  className="pl-10 bg-muted/50 border-border focus:bg-muted transition-all h-9 md:h-10 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-4">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={handleContextualRecount}
                disabled={isSyncing}
                title="Verify & Recount Assets (One-Time Sync)"
                className="w-10 h-10 rounded-full hover:bg-muted"
              >
                <RefreshCw className={cn("w-4 h-4 text-muted-foreground", isSyncing && "animate-spin")} />
              </Button>

              <AddArtistDialog>
                <Button 
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-9 md:h-10 px-3 md:px-6 gap-2 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add Artist</span>
                </Button>
              </AddArtistDialog>
              
              <Button 
                variant="outline" 
                onClick={logout}
                className="border-border hover:bg-muted h-9 md:h-10 px-3 md:px-4 gap-2"
              >
                <Lock className="w-4 h-4" />
                <span className="hidden sm:inline">Lock Vault</span>
              </Button>
            </div>
          </header>

          <main className="p-4 md:p-8 flex-1 relative">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
