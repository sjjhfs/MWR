"use client";

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Shield, ShieldCheck, Sun, Moon, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';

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

  // Handle theme switching by toggling the 'dark' class on the document root
  useEffect(() => {
    if (!mounted) return;
    
    const html = document.documentElement;
    if (isDarkMode) {
      html.classList.add('dark');
      localStorage.setItem('mwr_theme', 'dark');
    } else {
      html.classList.remove('dark');
      localStorage.setItem('mwr_theme', 'light');
    }
  }, [isDarkMode, mounted]);

  if (!mounted) return null;

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-12">
        <div>
          <h2 className="text-3xl font-headline font-bold mb-2">Vault Settings</h2>
          <p className="text-muted-foreground">Configure your private archive experience.</p>
        </div>

        <div className="space-y-8">
          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-primary">Security</h3>
            <div className="bg-card rounded-2xl border border-border divide-y divide-border shadow-sm">
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Shield className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <Label className="text-base font-bold">PIN Protection</Label>
                    <p className="text-sm text-muted-foreground">Enabled (Default 8-digit PIN)</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="border-border">Change PIN</Button>
              </div>
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <ShieldCheck className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <Label className="text-base font-bold">Administrative Access</Label>
                    <p className="text-sm text-muted-foreground">Access the secure vault management gateway</p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="border-border hover:bg-primary/10 hover:border-primary/50 transition-all font-bold"
                  onClick={() => router.push('/admin/dashboard')}
                >
                  Enter Page
                </Button>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-primary">System Setting</h3>
            <div className="bg-card rounded-2xl border border-border divide-y divide-border shadow-sm">
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {isDarkMode ? (
                    <Moon className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <Sun className="w-5 h-5 text-amber-500" />
                  )}
                  <div>
                    <Label className="text-base font-bold">Interface Theme</Label>
                    <p className="text-sm text-muted-foreground">
                      Currently using {isDarkMode ? 'Dark' : 'Light'} Mode
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Sun className="w-4 h-4 text-muted-foreground" />
                  <Switch 
                    checked={isDarkMode} 
                    onCheckedChange={setIsDarkMode} 
                  />
                  <Moon className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Zap className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <Label className="text-base font-bold">AI Enhancement Previews</Label>
                    <p className="text-sm text-muted-foreground">Enable experimental AI upscaling in media viewer</p>
                  </div>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </section>

          <section className="pt-8">
            <Button variant="destructive" className="w-full h-12 rounded-xl font-bold shadow-sm">
              Factory Reset Vault
            </Button>
            <p className="text-center text-xs text-muted-foreground mt-4">
              This will permanently delete ALL data across all synchronized devices.
            </p>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
