'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, HardDrive, Settings, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { useSidebar, Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';

export function AppSidebar() {
  const pathname = usePathname();
  const { isAdmin } = useVaultAuth();
  const { setOpenMobile } = useSidebar();

  const navItems = [
    { name: 'Home', href: '/dashboard', icon: Home },
    { name: 'Storage', href: '/dashboard/storage', icon: HardDrive },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
    ...(isAdmin ? [{ name: 'Admin', href: '/admin/dashboard', icon: ShieldCheck }] : []),
  ];

  return (
    <Sidebar className="border-none bg-transparent p-2 md:p-4">
      <div className="flex flex-col h-full rounded-2xl md:rounded-[2rem] glass shadow-2xl overflow-hidden">
        <SidebarHeader className="p-6 md:p-8">
          <h1 className="text-xl md:text-2xl font-headline font-bold tracking-tighter bg-gradient-to-br from-white to-white/40 bg-clip-text text-transparent">
            MWR VAULT
          </h1>
        </SidebarHeader>

        <SidebarContent className="px-3 md:px-4">
          <SidebarMenu className="space-y-1.5 md:space-y-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
              return (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    className={cn(
                      "flex items-center gap-3 md:gap-4 px-4 md:px-5 py-5 md:py-7 rounded-xl md:rounded-2xl transition-all duration-300 group h-auto",
                      isActive 
                        ? "bg-white/10 text-white border border-white/20 shadow-lg backdrop-blur-xl" 
                        : "text-white/40 hover:bg-white/5 hover:text-white"
                    )}
                    onClick={() => setOpenMobile(false)}
                  >
                    <Link href={item.href}>
                      <div className={cn(
                        "w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center transition-all",
                        isActive ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "bg-white/5 group-hover:bg-white/10"
                      )}>
                        <item.icon className="w-4 md:w-5 h-4 md:h-5" />
                      </div>
                      <span className="font-bold text-xs md:text-sm tracking-tight">{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarContent>

        <SidebarFooter className="p-6 md:p-8 space-y-6">
          <div className="text-center pt-2">
            <p className="text-[8px] md:text-[10px] text-white/10 uppercase tracking-[0.3em] font-bold">
              v1.2 // Liquid
            </p>
          </div>
        </SidebarFooter>
      </div>
    </Sidebar>
  );
}
