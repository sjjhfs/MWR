
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { Input } from '@/components/ui/input';

export default function LockScreen() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const { login, isAuthenticated } = useVaultAuth();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 8);
    setPin(value);
    if (error) setError(false);

    if (value.length === 8) {
      const success = login(value);
      if (success) {
        router.push('/dashboard');
      } else {
        setError(true);
        setPin('');
        setTimeout(() => setError(false), 500);
      }
    }
  };

  return (
    <main className="min-h-screen bg-mwr-dark flex items-center justify-center relative overflow-hidden">
      {/* Animated Gradient Glow */}
      <div className="absolute inset-0 bg-mwr-dark">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] gradient-glow opacity-30 animate-pulse" />
      </div>

      <div className={`relative z-10 w-full max-w-md p-8 text-center transition-transform ${error ? 'animate-shake' : ''}`}>
        <div className="mb-12 inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 border border-primary/20 shadow-[0_0_30px_rgba(81,161,242,0.2)]">
          <Lock className="w-8 h-8 text-primary" />
        </div>

        <h1 className="text-5xl font-headline font-bold tracking-tighter text-white mb-2">
          MWR VAULT
        </h1>
        <p className="text-muted-foreground mb-12 font-medium tracking-wide">
          Enter PIN to access
        </p>

        <div className="space-y-6">
          <Input
            type="password"
            value={pin}
            onChange={handlePinChange}
            placeholder="••••••••"
            className="h-16 text-center text-4xl tracking-[1.5em] font-bold bg-white/5 border-white/10 rounded-2xl focus:ring-primary focus:border-primary/50 text-white placeholder:text-white/10"
            maxLength={8}
            autoFocus
          />
          
          <div className="flex justify-center gap-2">
            {[...Array(8)].map((_, i) => (
              <div 
                key={i} 
                className={`w-3 h-3 rounded-full border border-white/20 transition-all duration-300 ${i < pin.length ? 'bg-primary border-primary scale-110 shadow-[0_0_10px_rgba(81,161,242,0.5)]' : 'bg-transparent'}`}
              />
            ))}
          </div>
        </div>

        <footer className="mt-24">
          <p className="text-xs text-white/20 font-medium tracking-widest uppercase">
            Creative Security Module Active
          </p>
        </footer>
      </div>
    </main>
  );
}
