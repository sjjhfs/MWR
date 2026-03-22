"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Shield, ArrowLeft, Loader2, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useVaultAuth } from '@/hooks/use-vault-auth';

export default function AdminLoginPage() {
  const [pin, setPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);
  const { loginAdminWithPin } = useVaultAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(false);

    const success = await loginAdminWithPin(pin);
    if (success) {
      router.push('/admin/dashboard');
    } else {
      setError(true);
      setIsLoading(false);
      setPin('');
    }
  };

  return (
    <main className="min-h-screen bg-mwr-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-headline font-bold text-white mb-2">Admin Gateway</h1>
          <p className="text-muted-foreground text-sm">Enter the secure administrative key</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-mwr-card p-8 rounded-3xl border border-white/5 space-y-6 shadow-2xl">
          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2 block">Admin PIN</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                <Input 
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter 8-digit key"
                  className="bg-white/5 border-white/10 h-12 pl-10 text-lg tracking-[0.2em] font-mono"
                  required
                  autoFocus
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="text-destructive text-xs font-medium text-center bg-destructive/10 p-3 rounded-xl border border-destructive/20 animate-shake">
              Access Denied: Invalid Administrative PIN.
            </p>
          )}

          <Button 
            type="submit" 
            disabled={isLoading}
            className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-lg rounded-xl"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify Identity"}
          </Button>

          <Button 
            type="button"
            variant="ghost" 
            onClick={() => router.push('/')}
            className="w-full text-muted-foreground hover:text-white gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Lock Screen
          </Button>
        </form>
      </div>
    </main>
  );
}
