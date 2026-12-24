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

  // Scroll Restoration Logic
  // This effect tracks and restores scroll position for each unique URL path.
  // It handles layout remounting by persisting position to sessionStorage.
  useEffect(() => {
    const scrollKey = `vault_scroll_${pathname}${searchParams.toString()}`;
    const savedPosition = sessionStorage.getItem(scrollKey);
    
    if (savedPosition) {
      // Calibrated delay (800ms) to allow for Firestore data hydration and Masonry layout settling.
      const timer = setTimeout(() => {
        window.scrollTo({
          top: parseInt(savedPosition, 10),
          behavior: 'auto'
        });
      }, 800);
      
      return () => clearTimeout(timer);
    } else {
      // Ensure new page views start at the top
      window.scrollTo(0, 0);
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollKey = `vault_scroll_${pathname}${searchParams.toString()}`;
      sessionStorage.setItem(scrollKey, window.scrollY.toString());
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [pathname, searchParams]);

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
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background">
        <AuroraBackground />
        <div className="flex flex-col items-center gap-6 relative z-10">
          <div className="relative">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-primary rounded-full animate-ping" />
            </div>
          </div>
          <p className="text-[10px] text-foreground/40 font-bold uppercase tracking-widest animate-pulse">Initializing Secure Environment</p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full text-foreground relative overflow-x-hidden">
        <AuroraBackground />
        
        <AppSidebar />
        
        <SidebarInset className="flex-1 flex flex-col bg-transparent min-w-0">
          <header className="h-16 md:h-20 flex items-center justify-between px-4 md:px-8 sticky top-0 z-40 gap-2 md:gap-4 mt-2 md:mt-4 mx-2 md:mx-4 mb-2 rounded-xl md:rounded-2xl glass shadow-lg">
            {/* Left Section: Nav & Search */}
            <div className="flex items-center gap-2 md:gap-6 flex-1 min-w-0">
              <SidebarTrigger className="shrink-0 text-foreground/60 hover:text-foreground" />
              
              {/* Responsive Search Bar */}
              <div className="relative flex items-center h-10 md:h-11 flex-1 bg-foreground/5 border border-foreground/10 focus-within:bg-foreground/10 focus-within:border-primary/20 rounded-lg md:rounded-xl overflow-hidden px-3 md:px-4 max-w-[160px] sm:max-w-sm transition-all duration-300">
                <Search className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0 text-foreground/20" />
                <Input 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Scan registry..." 
                  className="border-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 h-full text-xs md:text-sm text-foreground placeholder:text-foreground/20 ml-1.5 md:ml-2 w-full"
                />
              </div>
            </div>

            {/* Right Section: Actions - Expanding buttons hidden mobile labels */}
            <div className="flex items-center gap-1.5 md:gap-3 shrink-0">
              {/* Refresh Button */}
              <div 
                onClick={handleContextualRecount}
                className={cn(
                  "flex items-center justify-center h-10 md:h-11 px-0 md:hover:px-5 group transition-all duration-500 ease-out bg-foreground/5 border border-foreground/5 md:hover:bg-foreground/10 text-foreground/60 md:hover:text-foreground rounded-lg md:rounded-xl cursor-pointer overflow-hidden min-w-[40px] md:min-w-[44px]",
                  isSyncing && "cursor-not-allowed opacity-50"
                )}
              >
                <RefreshCw className={cn("w-4 h-4 shrink-0", isSyncing && "animate-spin")} />
                <span className="max-w-0 md:group-hover:max-w-[100px] opacity-0 md:group-hover:opacity-100 md:group-hover:ml-2 transition-all duration-500 whitespace-nowrap text-sm font-bold hidden md:inline">
                  Refresh
                </span>
              </div>

              {/* Add Artist Button */}
              <AddArtistDialog>
                <div className="flex items-center justify-center h-10 md:h-11 px-0 md:hover:px-5 group transition-all duration-500 ease-out bg-primary md:hover:bg-primary/90 text-primary-foreground font-bold rounded-lg md:rounded-xl shadow-lg shadow-primary/20 cursor-pointer overflow-hidden min-w-[40px] md:min-w-[44px]">
                  <Plus className="w-5 h-5 shrink-0" />
                  <span className="max-w-0 md:group-hover:max-w-[100px] opacity-0 md:group-hover:opacity-100 md:group-hover:ml-2 transition-all duration-500 whitespace-nowrap text-sm hidden md:inline">
                    Add
                  </span>
                </div>
              </AddArtistDialog>
              
              {/* Lock Button */}
              <div 
                onClick={logout}
                className="flex items-center justify-center h-10 md:h-11 px-0 md:hover:px-5 group transition-all duration-500 ease-out bg-foreground/5 border border-foreground/5 md:hover:bg-destructive/10 md:hover:border-destructive/20 text-foreground/60 md:hover:text-destructive rounded-lg md:rounded-xl cursor-pointer overflow-hidden min-w-[40px] md:min-w-[44px]"
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span className="max-w-0 md:group-hover:max-w-[100px] opacity-0 md:group-hover:opacity-100 md:group-hover:ml-2 transition-all duration-500 whitespace-nowrap text-sm font-bold hidden md:inline">
                  Lock
                </span>
              </div>
            </div>
          </header>

          <main className="p-4 md:p-8 flex-1 relative z-10">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
