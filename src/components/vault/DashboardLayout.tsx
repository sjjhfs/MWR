
"use client";

import { AppSidebar } from './Sidebar';
import { Search, Plus, Lock, Loader2, ShieldAlert } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { AddArtistDialog } from './AddArtistDialog';
import { useUser } from '@/firebase';
import { SidebarProvider, SidebarTrigger, SidebarInset } from '@/components/ui/sidebar';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, logout } = useVaultAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');

  // Handle redirects when auth state changes
  useEffect(() => {
    // We only redirect if we are CERTAIN we are not authenticated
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

  // Determine if we are still waiting for the Firebase Auth handshake
  // We wait if:
  // 1. isAuthenticated (from local storage) is still determining (null)
  // 2. OR isAuthenticated is true but the Firebase user object isn't ready yet
  const isSyncingAuth = isAuthenticated === null || (isAuthenticated === true && (isUserLoading || !user));

  if (isSyncingAuth) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/10 backdrop-blur-md">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-primary rounded-full animate-ping" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <p className="text-[10px] text-white/60 font-bold uppercase tracking-[0.4em] animate-pulse">
              Synchronizing Vault Access
            </p>
            <div className="w-24 h-[1px] bg-white/5 overflow-hidden">
              <div className="h-full bg-primary/40 animate-[sync_2s_ease-in-out_infinite]" />
            </div>
          </div>
        </div>
        <style jsx>{`
          @keyframes sync {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
      </div>
    );
  }

  // Graceful handling of unauthenticated state while redirect happens
  if (isAuthenticated === false) {
    return (
      <div className="flex min-h-screen bg-mwr-dark items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <ShieldAlert className="w-8 h-8 text-destructive animate-bounce" />
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">
            Security Check: Redirecting...
          </p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-mwr-dark w-full">
        <AppSidebar />
        <SidebarInset className="flex-1 flex flex-col bg-mwr-dark min-w-0">
          <header className="h-16 md:h-20 border-b border-border bg-mwr-dark/80 backdrop-blur-md flex items-center justify-between px-4 md:px-8 sticky top-0 z-40 gap-4">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <SidebarTrigger className="md:hidden text-white" />
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search assets..." 
                  className="pl-10 bg-white/5 border-white/10 focus:bg-white/10 transition-all h-9 md:h-10 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-4">
              <AddArtistDialog>
                <Button 
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-9 md:h-10 px-3 md:px-6 gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add Artist</span>
                </Button>
              </AddArtistDialog>
              <Button 
                variant="outline" 
                onClick={logout}
                className="border-white/10 hover:bg-white/5 h-9 md:h-10 px-3 md:px-4 gap-2"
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
