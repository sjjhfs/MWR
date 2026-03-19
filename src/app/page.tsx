
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Delete, XCircle } from 'lucide-react';
import { useVaultAuth } from '@/hooks/use-vault-auth';

export default function LockScreen() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const { login, isAuthenticated } = useVaultAuth();
  const router = useRouter();

  const handleAuth = useCallback((value: string) => {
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
  }, [login, router]);

  // Use useEffect to handle side effects when PIN reaches full length
  // This avoids the "Cannot update a component while rendering a different component" error
  useEffect(() => {
    if (pin.length === 8) {
      handleAuth(pin);
    }
  }, [pin, handleAuth]);

  const onKeyPress = useCallback((key: string) => {
    if (error) return;
    setPin((prev) => {
      if (prev.length >= 8) return prev;
      return prev + key;
    });
  }, [error]);

  const onDelete = useCallback(() => {
    setPin(prev => prev.slice(0, -1));
  }, []);

  const onClear = useCallback(() => {
    setPin('');
  }, []);

  // Support physical keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (error) return;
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
  }, [error, onKeyPress, onDelete, onClear]);

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const keypadButtons = [
    '1', '2', '3',
    '4', '5', '6',
    '7', '8', '9',
    'C', '0', 'DEL'
  ];

  return (
    <main className="min-h-screen bg-mwr-dark flex items-center justify-center relative overflow-hidden">
      {/* Animated Gradient Glow */}
      <div className="absolute inset-0 bg-mwr-dark">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] gradient-glow opacity-30 animate-pulse" />
      </div>

      <div className={`relative z-10 w-full max-sm p-8 text-center transition-transform ${error ? 'animate-shake' : ''}`}>
        <div className="mb-8 inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 border border-primary/20 shadow-[0_0_30px_rgba(81,161,242,0.2)]">
          <Lock className="w-6 h-6 text-primary" />
        </div>

        <h1 className="text-4xl font-headline font-bold tracking-tighter text-white mb-2">
          MWR VAULT
        </h1>
        <p className="text-muted-foreground mb-10 text-sm font-medium tracking-wide">
          Enter 8-digit PIN
        </p>

        {/* PIN Display Dots */}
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

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-4 max-w-[280px] mx-auto">
          {keypadButtons.map((btn) => {
            const isNumber = !isNaN(Number(btn));
            return (
              <button
                key={btn}
                onClick={() => {
                  if (btn === 'C') onClear();
                  else if (btn === 'DEL') onDelete();
                  else onKeyPress(btn);
                }}
                className={`h-16 w-full rounded-2xl flex items-center justify-center text-2xl font-bold transition-all active:scale-95 ${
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

        <footer className="mt-16">
          <p className="text-[10px] text-white/20 font-medium tracking-widest uppercase">
            Encrypted Session Active
          </p>
        </footer>
      </div>
    </main>
  );
}
