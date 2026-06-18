
"use client";

import { DashboardLayout } from '@/components/vault/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Shield, Smartphone, Monitor, Database, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const router = useRouter();

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-12">
        <div>
          <h2 className="text-3xl font-headline font-bold mb-2 text-white">Vault Settings</h2>
          <p className="text-muted-foreground">Configure your private archive experience.</p>
        </div>

        <div className="space-y-8">
          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-primary">Security</h3>
            <div className="bg-mwr-card rounded-2xl border border-white/5 divide-y divide-white/5">
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Shield className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <Label className="text-base font-bold">PIN Protection</Label>
                    <p className="text-sm text-muted-foreground">Enabled (Default 8-digit PIN)</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="border-white/10">Change PIN</Button>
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
                  className="border-white/10 hover:bg-primary/20 hover:border-primary/50 transition-all font-bold"
                  onClick={() => router.push('/admin/dashboard')}
                >
                  Enter Admin Page
                </Button>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-primary">Media Engine</h3>
            <div className="bg-mwr-card rounded-2xl border border-white/5 divide-y divide-white/5">
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Monitor className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <Label className="text-base font-bold">High Performance Mode</Label>
                    <p className="text-sm text-muted-foreground">Prefer smaller thumbnails for faster loading</p>
                  </div>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Database className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <Label className="text-base font-bold">AI Filename Suggestion</Label>
                    <p className="text-sm text-muted-foreground">Automatically analyze new uploads</p>
                  </div>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </section>

          <section className="pt-8">
            <Button variant="destructive" className="w-full h-12 rounded-xl font-bold">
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
