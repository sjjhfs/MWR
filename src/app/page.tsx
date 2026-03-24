
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Delete, XCircle, ShieldCheck, Loader2 } from 'lucide-react';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { Button } from '@/components/ui/button';

export default function EntrySystem() {
  const [isSystemLoading, setIsSystemLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const { loginWithPin, isAuthenticated } = useVaultAuth();
  const router = useRouter();

  // Initial System Loading Splash
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSystemLoading(false);
    }, 2500); // 2.5 second high-quality splash to ensure services are warm
    return () => clearTimeout(timer);
  }, []);

  const handleAuth = useCallback(async (value: string) => {
    if (value.length >= 8) {
      setIsVerifying(true);
      const success = await loginWithPin(value);
      if (success) {
        router.push('/dashboard');
      } else {
        setError(true);
        setPin('');
        setIsVerifying(false);
        setTimeout(() => setError(false), 500);
      }
    }
  }, [loginWithPin, router]);

  useEffect(() => {
    if (pin.length === 8) {
      handleAuth(pin);
    }
  }, [pin, handleAuth]);

  const onKeyPress = useCallback((key: string) => {
    if (error || isVerifying || isSystemLoading) return;
    setPin((prev) => {
      if (prev.length >= 8) return prev;
      return prev + key;
    });
  }, [error, isVerifying, isSystemLoading]);

  const onDelete = useCallback(() => {
    setPin(prev => prev.slice(0, -1));
  }, []);

  const onClear = useCallback(() => {
    setPin('');
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (error || isVerifying || isSystemLoading) return;
      if (e.key >= '0' && e.key <= '9') {
        onKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        onDelete();
      } else if (e.key === 'Escape') {
        onClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [error, isVerifying, isSystemLoading, onKeyPress, onDelete, onClear]);

  useEffect(() => {
    if (isAuthenticated && !isSystemLoading) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, isSystemLoading, router]);

  if (isSystemLoading) {
    return (
      <main className="min-h-screen bg-mwr-dark flex flex-col items-center justify-center text-center p-8">
        <div className="w-24 h-24 mb-8 relative">
          {/* Outer rotating ring */}
          <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
          <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          
          {/* Inner pulsating icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <ShieldCheck className="w-10 h-10 text-primary animate-pulse" />
          </div>
        </div>
        
        <h2 className="text-xl font-headline font-bold text-white tracking-[0.3em] uppercase animate-pulse">
          Loading MWR Vault...
        </h2>
        <div className="mt-6 flex flex-col items-center gap-2">
          <p className="text-[10px] text-white/30 uppercase tracking-[0.2em] font-medium">
            Establishing Secure Session
          </p>
          <div className="w-32 h-1 bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-primary/40 animate-[loading_2.5s_ease-in-out_infinite]" style={{ width: '40%' }} />
          </div>
        </div>

        <style jsx>{`
          @keyframes loading {
            0% { transform: translateX(-100%); }
            50% { transform: translateX(100%); }
            100% { transform: translateX(-100%); }
          }
        `}</style>
      </main>
    );
  }

  const keypadButtons = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'DEL'];

  return (
    <main className="min-h-screen bg-mwr-dark flex items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-mwr-dark">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] gradient-glow opacity-30 animate-pulse" />
      </div>

      <div className={`relative z-10 w-full max-sm p-8 text-center transition-all duration-500 ${error ? 'animate-shake' : ''}`}>
        <div className="mb-8 inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border border-primary/20 shadow-[0_0_30px_rgba(81,161,242,0.2)]">
          {isVerifying ? <Loader2 className="w-6 h-6 text-primary animate-spin" /> : <Lock className="w-6 h-6 text-primary" />}
        </div>

        <h1 className="text-4xl font-headline font-bold tracking-tighter text-white mb-2">
          MWR VAULT
        </h1>
        <p className="text-muted-foreground mb-10 text-sm font-medium tracking-wide">
          Enter 8-digit Access PIN
        </p>

        <div className="flex justify-center gap-4 mb-12">
          {[...Array(8)].map((_, i) => (
            <div 
              key={i} 
              className={`w-4 h-4 rounded-full border-2 transition-all duration-300 ${
                i < pin.length 
                  ? 'bg-primary border-primary scale-125 shadow-[0_0_15px_rgba(81,161,242,0.6)]' 
                  : error 
                    ? 'border-destructive bg-destructive/20 animate-pulse'
                    : 'bg-transparent border-white/20'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-4 max-w-[280px] mx-auto mb-12">
          {keypadButtons.map((btn) => {
            const isNumber = !isNaN(Number(btn));
            return (
              <button
                key={btn}
                disabled={isVerifying}
                onClick={() => {
                  if (btn === 'C') onClear();
                  else if (btn === 'DEL') onDelete();
                  else onKeyPress(btn);
                }}
                className={`h-16 w-full rounded-2xl flex items-center justify-center text-2xl font-bold transition-all active:scale-95 disabled:opacity-50 ${
                  isNumber 
                    ? 'bg-white/5 border border-white/5 text-white hover:bg-white/10 hover:border-white/10' 
                    : btn === 'C'
                      ? 'bg-white/5 border border-white/5 text-muted-foreground hover:text-white hover:bg-white/10'
                      : 'bg-white/5 border border-white/5 text-muted-foreground hover:text-destructive hover:bg-destructive/10'
                }`}
              >
                {btn === 'C' ? <XCircle className="w-6 h-6" /> : btn === 'DEL' ? <Delete className="w-6 h-6" /> : btn}
              </button>
            );
          })}
        </div>

        <footer className="mt-8 flex flex-col items-center gap-6">
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => router.push('/admin/login')}
            className="text-white/40 hover:text-primary gap-2 text-[10px] uppercase tracking-widest font-bold"
          >
            <ShieldCheck className="w-3 h-3" />
            Admin Gateway
          </Button>
          <p className="text-[10px] text-white/20 font-medium tracking-widest uppercase">
            Encrypted Session Active
          </p>
        </footer>
      </div>
    </main>
  );
}
