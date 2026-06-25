
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, HardDrive, Settings, Lock, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { useSidebar, Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';

export function AppSidebar() {
  const pathname = usePathname();
  const { logout, isAdmin } = useVaultAuth();
  const { setOpenMobile } = useSidebar();

  const navItems = [
    { name: 'Home', href: '/dashboard', icon: Home },
    { name: 'Storage', href: '/dashboard/storage', icon: HardDrive },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
    ...(isAdmin ? [{ name: 'Admin', href: '/admin/dashboard', icon: ShieldCheck }] : []),
  ];

  return (
    <Sidebar className="border-r border-border bg-card">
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
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground shadow-sm" 
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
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
          <div className="bg-muted rounded-xl p-4 border border-border">
            <div className="flex items-center gap-2 mb-2">
              <HardDrive className="w-3 h-3 text-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Cloud Archive</span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed mb-3">
              Manage your storage capacity and view assets.
            </p>
            <Link 
              href="/dashboard/storage" 
              className="text-[10px] font-bold text-primary hover:underline uppercase tracking-widest"
              onClick={() => setOpenMobile(false)}
            >
              View Usage Details
            </Link>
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
              MWR Vault v1.1
            </p>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
