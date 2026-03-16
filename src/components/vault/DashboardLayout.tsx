
"use client";

import { Sidebar } from './Sidebar';
import { Search, Plus, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useVaultStore } from '@/lib/store';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, logout } = useVaultAuth();
  const { addArtist } = useVaultStore();
  const router = useRouter();
  const [search, setSearch] = useState('');

  if (isAuthenticated === false) {
    router.push('/');
    return null;
  }

  const handleAddArtist = () => {
    const name = prompt("Enter artist name:");
    if (name) addArtist(name);
  };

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
            <Button 
              onClick={handleAddArtist}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 gap-2"
            >
              <Plus className="w-4 h-4" />
              Add New Artist
            </Button>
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
