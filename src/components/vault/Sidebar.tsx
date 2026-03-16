
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, HardDrive, Settings, Lock } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collectionGroup } from 'firebase/firestore';

export function Sidebar() {
  const pathname = usePathname();
  const { logout } = useVaultAuth();
  const db = useFirestore();
  const { user } = useUser();

  const mediaQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collectionGroup(db, 'media');
  }, [db, user]);

  const { data: allMedia } = useCollection(mediaQuery);

  const totalBytes = allMedia?.reduce((acc, m) => acc + (m.fileSize || 0), 0) || 0;
  const maxBytes = 10 * 1024 * 1024 * 1024; // 10 GB

  const usageGB = (totalBytes / (1024 ** 3)).toFixed(1);
  const maxGB = (maxBytes / (1024 ** 3)).toFixed(0);
  const usagePercent = (totalBytes / maxBytes) * 100;

  const navItems = [
    { name: 'Home', href: '/dashboard', icon: Home },
    { name: 'Storage', href: '/dashboard/storage', icon: HardDrive },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-mwr-card border-r border-border h-screen flex flex-col sticky top-0 overflow-y-auto">
      <div className="p-8">
        <h1 className="text-2xl font-headline font-bold tracking-tight text-primary">MWR VAULT</h1>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group",
                isActive 
                  ? "bg-primary text-primary-foreground" 
                  : "text-muted-foreground hover:bg-white/5 hover:text-white"
              )}
            >
              <item.icon className={cn("w-5 h-5", isActive ? "" : "group-hover:text-primary")} />
              <span className="font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-6 border-t border-border">
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-muted-foreground">Storage Used</span>
              <span>{usageGB} GB / {maxGB} GB</span>
            </div>
            <Progress value={usagePercent} className="h-1.5" />
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
          >
            <Lock className="w-5 h-5" />
            <span className="font-medium">Lock Vault</span>
          </button>
        </div>
        
        <div className="mt-8 text-center">
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium opacity-50">
            MWR Vault v1.0
          </p>
        </div>
      </div>
    </aside>
  );
}
