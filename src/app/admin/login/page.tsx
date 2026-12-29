
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Loader2, ArrowLeft, KeyRound } from 'lucide-react';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

function AuroraBackground() {
  return (
    <div className="aurora-container pointer-events-none">
      <div className="aurora-blob aurora-1 opacity-20 grayscale" />
      <div className="aurora-blob aurora-2 opacity-10 grayscale" />
      <div className="aurora-blob aurora-3 opacity-15 grayscale" />
    </div>
  );
}

export default function AdminLoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const { loginAdminWithPassword, isAdmin } = useVaultAuth();
  const router = useRouter();

  const handleAuth = useCallback(async () => {
    if (!password || isVerifying) return;
    
    setIsVerifying(true);
    const success = await loginAdminWithPassword(password);
    
    if (success) {
      router.push('/admin/dashboard');
    } else {
      setError(true);
      setPassword('');
      setIsVerifying(false);
      // Reset error state after animation
      setTimeout(() => setError(false), 1000);
    }
  }, [password, isVerifying, loginAdminWithPassword, router]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAuth();
    }
  };

  useEffect(() => {
    if (isAdmin) {
      router.push('/admin/dashboard');
    }
  }, [isAdmin, router]);

  return (
    <main className="min-h-screen bg-background flex items-center justify-center relative overflow-hidden p-4">
      <AuroraBackground />

      <div className={cn(
        "relative z-10 w-full max-w-sm text-center transition-all duration-500",
        error ? "animate-shake" : ""
      )}>
        <div className={cn(
          "mb-12 inline-flex items-center justify-center w-20 h-20 rounded-[2rem] glass-morphism shadow-2xl relative group transition-colors duration-300",
          error ? "border-destructive/50 bg-destructive/10" : ""
        )}>
          {isVerifying ? (
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          ) : (
            <Shield className={cn(
              "w-8 h-8 transition-colors duration-300",
              error ? "text-destructive" : "text-white"
            )} />
          )}
          <div className="absolute inset-0 rounded-[2rem] bg-white/5 animate-pulse" />
        </div>

        <div className="space-y-6">
          <div className="relative group">
            <div className="absolute left-4 top-1/2 -translate-y-1/2">
              <KeyRound className={cn(
                "w-5 h-5 transition-colors",
                error ? "text-destructive" : "text-white/20 group-focus-within:text-white"
              )} />
            </div>
            <Input 
              type="password"
              placeholder="Administrative Key"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isVerifying}
              autoFocus
              className={cn(
                "h-14 pl-12 pr-4 bg-white/5 backdrop-blur-2xl border-white/10 rounded-2xl text-white placeholder:text-white/10 focus-visible:ring-0 focus-visible:ring-offset-0 text-center tracking-[0.2em] font-mono transition-all",
                error ? "border-destructive ring-1 ring-destructive" : "focus:border-white/20"
              )}
            />
          </div>

          <Button 
            onClick={handleAuth}
            disabled={!password || isVerifying}
            className="w-full h-14 bg-white hover:bg-white/90 text-black font-bold rounded-2xl shadow-xl shadow-white/5 transition-all active:scale-95 disabled:opacity-50"
          >
            {isVerifying ? "Verifying..." : "Verify Identity"}
          </Button>
        </div>

        <footer className="mt-12 flex flex-col items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => router.push('/')}
            className="text-foreground/20 hover:text-white gap-2 text-[10px] uppercase tracking-[0.4em] font-bold transition-all hover:tracking-[0.5em]"
          >
            <ArrowLeft className="w-3 h-3" />
            Back
          </Button>
        </footer>
      </div>
    </main>
  );
}
