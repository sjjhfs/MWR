
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, HardDrive, Settings, Lock } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collectionGroup } from 'firebase/firestore';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from '@/components/ui/sidebar';

export function AppSidebar() {
  const pathname = usePathname();
  const { logout } = useVaultAuth();
  const db = useFirestore();
  const { user } = useUser();
  const { setOpenMobile } = useSidebar();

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
    <Sidebar className="border-r border-border bg-mwr-card">
      <SidebarHeader className="p-6">
        <h1 className="text-2xl font-headline font-bold tracking-tight text-primary">MWR VAULT</h1>
      </SidebarHeader>

      <SidebarContent className="px-4">
        <SidebarMenu className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <SidebarMenuItem key={item.name}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  className={cn(
                    "flex items-center gap-3 px-4 py-6 rounded-xl transition-all duration-200 group h-auto",
                    isActive 
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" 
                      : "text-muted-foreground hover:bg-white/5 hover:text-white"
                  )}
                  onClick={() => setOpenMobile(false)}
                >
                  <Link href={item.href}>
                    <item.icon className={cn("w-5 h-5", isActive ? "" : "group-hover:text-primary")} />
                    <span className="font-semibold text-base">{item.name}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-6 border-t border-border">
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
              <span className="text-white/40">Storage Used</span>
              <span className="text-white/80">{usageGB} GB / {maxGB} GB</span>
            </div>
            <Progress value={usagePercent} className="h-2 bg-white/5" />
          </div>

          <button
            onClick={() => {
              setOpenMobile(false);
              logout();
            }}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all border border-transparent hover:border-destructive/20"
          >
            <Lock className="w-5 h-5" />
            <span className="font-bold">Lock Vault</span>
          </button>
          
          <div className="text-center pt-2">
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold opacity-30">
              MWR Vault v1.0
            </p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
