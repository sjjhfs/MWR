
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
import { collection, collectionGroup, getDocs, query, doc } from 'firebase/firestore';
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

  // Handle redirects when auth state changes
  useEffect(() => {
    if (isAuthenticated === false) {
      router.replace('/');
    }
  }, [isAuthenticated, router]);

  // Handle search debouncing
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

  const handleGlobalRefresh = async () => {
    if (!db) return;
    setIsSyncing(true);
    
    try {
      // 1. Scan EVERY media file in the vault (Collection Group)
      // This is the "Look at every file" part - ensuring we find orphans or miscounted files.
      const mediaSnap = await getDocs(query(collectionGroup(db, 'media')));
      const allMedia = mediaSnap.docs.map(d => ({ ...d.data(), id: d.id }));
      
      // 2. Get all Artists to map the "Artist Folders"
      const artistsSnap = await getDocs(collection(db, 'artists'));
      let totalUpdated = 0;

      for (const artistDoc of artistsSnap.docs) {
        const artistId = artistDoc.id;
        
        // Find all files that belong to this artist, regardless of album
        const artistFiles = allMedia.filter((m: any) => m.artistId === artistId);
        
        // 3. Get all Albums for this artist to reconcile the "Album Segments"
        const albumsSnap = await getDocs(collection(db, 'artists', artistId, 'albums'));
        
        for (const albumDoc of albumsSnap.docs) {
          const albumId = albumDoc.id;
          const actualCount = artistFiles.filter((m: any) => m.albumId === albumId).length;
          
          const currentData = albumDoc.data();
          if (currentData.mediaCount !== actualCount) {
            updateDocumentNonBlocking(doc(db, 'artists', artistId, 'albums', albumId), {
              mediaCount: actualCount,
              updatedAt: new Date().toISOString()
            });
            totalUpdated++;
          }
        }
      }

      toast({
        title: "Vault Scan Complete",
        description: `Analyzed all artist folders. Successfully loaded and synced ${totalUpdated} archive segments.`,
      });
    } catch (err) {
      console.error("Global Refresh Error:", err);
      toast({
        variant: "destructive",
        title: "Refresh Failed",
        description: "An error occurred while scanning the vault assets.",
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Determine if we are still waiting for the Firebase Auth handshake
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
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest animate-pulse">Syncing Vault Session</p>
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
                  placeholder="Search assets..." 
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
                title="Refresh Vault & Sync Assets"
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
