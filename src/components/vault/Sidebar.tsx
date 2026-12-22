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
    <Sidebar className="border-none bg-transparent p-4">
      <div className="flex flex-col h-full rounded-[2rem] glass shadow-2xl overflow-hidden">
        <SidebarHeader className="p-8">
          <h1 className="text-2xl font-headline font-bold tracking-tighter bg-gradient-to-br from-white to-white/40 bg-clip-text text-transparent">
            MWR VAULT
          </h1>
        </SidebarHeader>

        <SidebarContent className="px-4">
          <SidebarMenu className="space-y-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
              return (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    className={cn(
                      "flex items-center gap-4 px-5 py-7 rounded-2xl transition-all duration-300 group h-auto",
                      isActive 
                        ? "bg-white/10 text-white border border-white/20 shadow-lg backdrop-blur-xl" 
                        : "text-white/40 hover:bg-white/5 hover:text-white"
                    )}
                    onClick={() => setOpenMobile(false)}
                  >
                    <Link href={item.href}>
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                        isActive ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "bg-white/5 group-hover:bg-white/10"
                      )}>
                        <item.icon className="w-5 h-5" />
                      </div>
                      <span className="font-bold text-sm tracking-tight">{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarContent>

        <SidebarFooter className="p-8 space-y-6">
          <div className="bg-white/[0.02] rounded-2xl p-5 border border-white/5 backdrop-blur-md">
            <div className="flex items-center gap-2 mb-3">
              <HardDrive className="w-4 h-4 text-primary" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-white/30">Vault Metrics</span>
            </div>
            <p className="text-[10px] text-white/20 leading-relaxed mb-4">
              Real-time monitoring of archive capacity.
            </p>
            <Link 
              href="/dashboard/storage" 
              className="inline-flex items-center h-8 px-4 rounded-lg bg-white/5 text-[10px] font-bold text-white/60 hover:text-white hover:bg-white/10 transition-all uppercase tracking-widest"
              onClick={() => setOpenMobile(false)}
            >
              Analyze
            </Link>
          </div>

          <button
            onClick={() => {
              setOpenMobile(false);
              logout();
            }}
            className="flex items-center gap-4 px-5 py-4 w-full rounded-2xl text-white/40 hover:bg-destructive/10 hover:text-destructive transition-all border border-transparent hover:border-destructive/20 group"
          >
            <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-destructive/20 transition-all">
              <Lock className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">Lock Vault</span>
          </button>
          
          <div className="text-center pt-2">
            <p className="text-[10px] text-white/10 uppercase tracking-[0.3em] font-bold">
              v1.2 // Liquid
            </p>
          </div>
        </SidebarFooter>
      </div>
    </Sidebar>
  );
}