
"use client";

import { Sidebar } from './Sidebar';
import { Search, Plus, Lock, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { AddArtistDialog } from './AddArtistDialog';
import { useUser } from '@/firebase';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, logout } = useVaultAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (isAuthenticated === false) {
      router.push('/');
    }
  }, [isAuthenticated, router]);

  // Derived loading state: we are "loading" if:
  // 1. We don't know the local auth status yet (isAuthenticated === null)
  // 2. Firebase is still determining the auth state (isUserLoading === true)
  // 3. We are locally authenticated but the Firebase user session hasn't started yet (isAuthenticated && !user)
  const isSyncingAuth = isAuthenticated === null || isUserLoading || (isAuthenticated === true && !user);

  if (isSyncingAuth) {
    return (
      <div className="flex min-h-screen bg-mwr-dark items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest animate-pulse">Synchronizing Vault Access</p>
        </div>
      </div>
    );
  }

  // If we've explicitly failed auth, don't show the dashboard content while redirecting
  if (isAuthenticated === false) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-mwr-dark">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <header className="h-20 border-b border-border bg-mwr-dark/80 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-40">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search artists, albums, or media..." 
              className="pl-10 bg-white/5 border-white/10 focus:bg-white/10 transition-all"
            />
          </div>

          <div className="flex items-center gap-4">
            <AddArtistDialog>
              <Button 
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 gap-2"
              >
                <Plus className="w-4 h-4" />
                Add New Artist
              </Button>
            </AddArtistDialog>
            <Button 
              variant="outline" 
              onClick={logout}
              className="border-white/10 hover:bg-white/5 gap-2"
            >
              <Lock className="w-4 h-4" />
              Lock
            </Button>
          </div>
        </header>

        <main className="p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
