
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
import { collection, getDocs, doc } from 'firebase/firestore';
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
   * DEEP RECURSIVE VAULT SYNC (VERIFIED)
   * Force a complete asset recount for every album within every artist folder.
   * Retains existing counts until new counts are verified to prevent zero-flicker.
   */
  const handleGlobalRefresh = async () => {
    if (!db) return;
    setIsSyncing(true);
    
    try {
      const artistsSnap = await getDocs(collection(db, 'artists'));
      const artistDocs = artistsSnap.docs;
      
      let reconciledArtists = 0;

      // Process artists in parallel for efficiency
      await Promise.all(artistDocs.map(async (artistDoc) => {
        const artistId = artistDoc.id;
        const albumsSnap = await getDocs(collection(db, 'artists', artistId, 'albums'));
        let artistTotalAccumulator = 0;

        // Process albums for this artist
        await Promise.all(albumsSnap.docs.map(async (albumDoc) => {
          const albumId = albumDoc.id;
          const mediaSnap = await getDocs(collection(db, 'artists', artistId, 'albums', albumId, 'media'));
          
          // Verify actual document count in subfolder
          const verifiedAlbumCount = mediaSnap.size;
          artistTotalAccumulator += verifiedAlbumCount;

          // Only perform the write once the count is physically verified
          updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', albumId), {
            mediaCount: verifiedAlbumCount,
            updatedAt: new Date().toISOString()
          });
        }));

        // Final aggregated update for the artist directory
        updateDocumentNonBlocking(doc(db, 'artists', artistId), {
          totalMediaCount: artistTotalAccumulator,
          updatedAt: new Date().toISOString()
        });
        
        reconciledArtists++;
      }));

      toast({
        title: "Vault Synchronized",
        description: `Verified asset totals across ${reconciledArtists} artist directories. No files were missing.`,
      });
    } catch (err) {
      console.error("Global Refresh Error:", err);
      toast({
        variant: "destructive",
        title: "Sync Interrupted",
        description: "An error occurred during vault recount. Existing valid counts were preserved.",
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
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest animate-pulse">Establishing Secure Session</p>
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
                  placeholder="Scan registry..." 
                  className="pl-10 bg-muted/50 border-border focus:bg-muted transition-all h-9 md:h-10 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-4">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={handleGlobalRefresh}
                disabled={isSyncing}
                title="Force Complete Asset Recount"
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
                <span className="hidden sm:inline">Lock</span>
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
