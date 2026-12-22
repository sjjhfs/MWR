"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Delete, XCircle, ShieldCheck, Loader2 } from 'lucide-react';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { Button } from '@/components/ui/button';

function AuroraBackground() {
  return (
    <div className="aurora-container pointer-events-none">
      <div className="aurora-blob aurora-1" />
      <div className="aurora-blob aurora-2" />
      <div className="aurora-blob aurora-3" />
    </div>
  );
}

export default function EntrySystem() {
  const [isSystemLoading, setIsSystemLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const { loginWithPin, isAuthenticated } = useVaultAuth();
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSystemLoading(false);
    }, 2500); 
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
      <main className="min-h-screen bg-[#050505] flex flex-col items-center justify-center text-center p-8 overflow-hidden">
        <AuroraBackground />
        <div className="w-24 h-24 relative z-10">
          <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
          <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <ShieldCheck className="w-10 h-10 text-primary animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  const keypadButtons = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'DEL'];

  return (
    <main className="min-h-screen bg-[#050505] flex items-center justify-center relative overflow-hidden p-4">
      <AuroraBackground />

      <div className={`relative z-10 w-full max-w-md p-10 text-center transition-all duration-500 rounded-[3rem] glass shadow-2xl border-white/20 ${error ? 'animate-shake' : ''}`}>
        <div className="mb-8 inline-flex items-center justify-center w-20 h-20 rounded-[2rem] glass-morphism shadow-2xl relative group">
          {isVerifying ? (
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          ) : (
            <Lock className="w-8 h-8 text-white group-hover:text-primary transition-colors duration-500" />
          )}
          <div className="absolute inset-0 rounded-[2rem] bg-primary/10 animate-pulse" />
        </div>

        <h1 className="text-4xl font-headline font-bold tracking-tighter text-white mb-2 bg-gradient-to-br from-white to-white/40 bg-clip-text text-transparent">
          MWR VAULT
        </h1>
        <p className="text-white/40 mb-12 text-xs font-bold uppercase tracking-[0.3em]">
          Secure Entry Sequence
        </p>

        <div className="flex justify-center gap-4 mb-16">
          {[...Array(8)].map((_, i) => (
            <div 
              key={i} 
              className={`w-4 h-4 rounded-full border-2 transition-all duration-500 ${
                i < pin.length 
                  ? 'bg-primary border-primary scale-125 shadow-[0_0_25px_rgba(81,161,242,0.8)]' 
                  : error 
                    ? 'border-destructive bg-destructive/20 animate-pulse'
                    : 'bg-white/5 border-white/20'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-5 max-w-[320px] mx-auto mb-12">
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
                className={`h-20 w-full rounded-[1.5rem] flex items-center justify-center text-2xl font-bold transition-all active:scale-90 disabled:opacity-50 glass border-white/5 hover:border-white/20 hover:scale-105 hover:bg-white/10 ${
                  !isNumber 
                    ? btn === 'C'
                      ? 'text-white/40 hover:text-white'
                      : 'text-white/40 hover:text-destructive'
                    : 'text-white'
                }`}
              >
                {btn === 'C' ? <XCircle className="w-7 h-7" /> : btn === 'DEL' ? <Delete className="w-7 h-7" /> : btn}
              </button>
            );
          })}
        </div>

        <footer className="mt-12 flex flex-col items-center gap-8">
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => router.push('/admin/login')}
            className="text-white/20 hover:text-primary gap-2 text-[10px] uppercase tracking-[0.4em] font-bold transition-all hover:tracking-[0.5em]"
          >
            <ShieldCheck className="w-3 h-3" />
            Admin Gateway
          </Button>
          <div className="flex items-center gap-4">
            <div className="h-px w-8 bg-white/5" />
            <p className="text-[9px] text-white/10 font-bold tracking-[0.5em] uppercase">
              End-to-End Encrypted
            </p>
            <div className="h-px w-8 bg-white/5" />
          </div>
        </footer>
      </div>
    </main>
  );
}