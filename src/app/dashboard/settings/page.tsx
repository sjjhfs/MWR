"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Shield, ShieldCheck, Sun, Moon, Trash2, KeyRound, Palette, Settings2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Load theme preference on mount
  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem('mwr_theme');
    if (savedTheme) {
      setIsDarkMode(savedTheme === 'dark');
    } else {
      setIsDarkMode(true);
    }
  }, []);

  // Handle theme switching by toggling the 'dark' class and updating persistence (local + cookie)
  useEffect(() => {
    if (!mounted) return;
    
    const html = document.documentElement;
    const theme = isDarkMode ? 'dark' : 'light';
    
    // Immediate visual feedback
    if (isDarkMode) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    
    // Persistence for cross-session and SSR consistency
    localStorage.setItem('mwr_theme', theme);
    document.cookie = `mwr_theme=${theme}; path=/; max-age=31536000; SameSite=Lax`;
  }, [isDarkMode, mounted]);

  if (!mounted) return null;

  return (
    <div className="max-w-5xl space-y-12 pb-24">
      <header>
        <div className="flex items-center gap-2 mb-2">
          <Settings2 className="w-4 h-4 text-primary animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/40">Vault Configuration</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-headline font-bold text-white tracking-tight">System Settings</h1>
        <p className="text-white/40 text-sm mt-3 max-w-lg leading-relaxed">
          Manage secure entry protocols, administrative access gateways, and interface visual parameters.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10">
        {/* SECURITY ARCHITECTURE */}
        <section className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <Shield className="w-4 h-4 text-primary" />
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">Security Architecture</h3>
          </div>
          
          <div className="glass-morphism rounded-[2.5rem] border-white/10 overflow-hidden divide-y divide-white/5 shadow-2xl shadow-black/40">
            {/* PIN Row */}
            <div className="p-8 md:p-10 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <Label className="text-lg font-bold text-white">PIN Protection</Label>
                  <p className="text-[11px] text-white/40 uppercase tracking-widest">Enabled (Default 8-Digit PIN)</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 shrink-0">
                  <KeyRound className="w-6 h-6 text-white/20" />
                </div>
              </div>
              <Button variant="outline" className="w-full h-14 bg-white/5 border-white/10 text-white font-bold rounded-2xl hover:bg-white/10 transition-all text-[10px] uppercase tracking-[0.2em] shadow-lg">
                Modify Entry Key
              </Button>
            </div>

            {/* Admin Row */}
            <div className="p-8 md:p-10 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <Label className="text-lg font-bold text-white">Admin Gateway</Label>
                  <p className="text-[11px] text-white/40 uppercase tracking-widest">Maintenance & Sync Console</p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 shrink-0 shadow-lg shadow-primary/10">
                  <ShieldCheck className="w-6 h-6 text-primary" />
                </div>
              </div>
              <Button 
                onClick={() => router.push('/admin/dashboard')}
                className="w-full h-14 bg-primary/10 border border-primary/20 text-primary font-bold rounded-2xl hover:bg-primary/20 transition-all text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-primary/5"
              >
                Access Gateway
              </Button>
            </div>
          </div>
        </section>

        {/* VISUAL PREFERENCES */}
        <section className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <Palette className="w-4 h-4 text-secondary" />
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">Visual Parameters</h3>
          </div>

          <div className="glass-morphism rounded-[2.5rem] border-white/10 p-8 md:p-10 shadow-2xl shadow-black/40 space-y-10">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <Label className="text-lg font-bold text-white">Interface Theme</Label>
                <p className="text-[11px] text-white/40 uppercase tracking-widest">
                  {isDarkMode ? 'Liquid Deep Space' : 'Standard Contrast'}
                </p>
              </div>
              <div className="flex items-center gap-4 p-2 bg-white/5 rounded-full border border-white/10 backdrop-blur-xl">
                <div className={cn(
                  "p-2 rounded-full transition-all duration-500",
                  !isDarkMode ? "bg-amber-400/20 text-amber-400" : "text-white/10"
                )}>
                  <Sun className="w-4 h-4" />
                </div>
                <Switch 
                  checked={isDarkMode} 
                  onCheckedChange={setIsDarkMode}
                  className="data-[state=checked]:bg-primary"
                />
                <div className={cn(
                  "p-2 rounded-full transition-all duration-500",
                  isDarkMode ? "bg-primary/20 text-primary" : "text-white/10"
                )}>
                  <Moon className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Preview Frame */}
            <div className="aspect-[16/10] relative rounded-3xl overflow-hidden border border-white/10 group shadow-2xl">
              <div className={cn(
                "absolute inset-0 transition-colors duration-700",
                isDarkMode ? "bg-[#020202]" : "bg-white"
              )} />
              <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
                <div className={cn(
                  "w-48 h-48 blur-[80px] rounded-full opacity-40 animate-pulse transition-all duration-1000",
                  isDarkMode ? "bg-primary" : "bg-amber-400"
                )} />
              </div>
              <div className="absolute inset-0 glass-morphism opacity-30" />
              <div className="absolute bottom-6 left-6 right-6 space-y-3">
                 <div className="h-1.5 rounded-full bg-white/10 w-1/3" />
                 <div className="h-1.5 rounded-full bg-white/5 w-1/2" />
              </div>
              <div className="absolute top-6 left-6 w-10 h-10 rounded-xl bg-white/10 border border-white/10" />
            </div>
          </div>
        </section>
      </div>

      {/* DANGER ZONE */}
      <section className="pt-16">
        <div className="glass-morphism rounded-[2.5rem] p-10 md:p-12 border-destructive/20 hover:border-destructive/40 transition-all duration-700 group shadow-2xl shadow-destructive/5 relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-10 relative z-10">
            <div className="space-y-3">
              <h3 className="text-2xl font-bold text-white flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center border border-destructive/20 group-hover:bg-destructive/20 transition-colors">
                  <Trash2 className="w-5 h-5 text-destructive" />
                </div>
                Factory Reset Vault
              </h3>
              <p className="text-[11px] text-white/40 uppercase tracking-[0.1em] leading-relaxed max-w-xl font-bold">
                Permanently purge all artist registries, album segments, and Base64 assets. Local authentication credentials will be invalidated across all devices. This operation cannot be reversed.
              </p>
            </div>
            <Button variant="destructive" className="h-16 px-12 rounded-2xl font-bold text-[10px] uppercase tracking-[0.3em] shadow-2xl shadow-destructive/20 active:scale-95 transition-all bg-destructive/80 hover:bg-destructive">
              Execute Purge
            </Button>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-destructive/5 blur-[100px] rounded-full pointer-events-none" />
        </div>
      </section>
    </div>
  );
}
