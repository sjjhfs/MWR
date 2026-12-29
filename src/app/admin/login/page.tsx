
"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Loader2, ArrowLeft, KeyRound } from 'lucide-react';
import { useVaultAuth } from '@/hooks/use-vault-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/**
 * Monochrome Aurora Background
 * Provides a high-fidelity depth effect without the use of color.
 */
function AuroraBackground() {
  return (
    <div className="aurora-container pointer-events-none">
      <div className="aurora-blob aurora-1 opacity-20 grayscale scale-125" />
      <div className="aurora-blob aurora-2 opacity-10 grayscale scale-150" />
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
        {/* Liquid Glass Icon Container */}
        <div className={cn(
          "mb-12 inline-flex items-center justify-center w-24 h-24 rounded-[2.5rem] glass-morphism shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative group transition-all duration-500 border-white/20",
          error ? "border-destructive/50 bg-destructive/10" : "bg-white/5"
        )}>
          {isVerifying ? (
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          ) : (
            <Shield className={cn(
              "w-9 h-9 transition-colors duration-300",
              error ? "text-destructive" : "text-white"
            )} />
          )}
          {/* Internal Glass Glow */}
          <div className="absolute inset-0 rounded-[2.5rem] bg-white/[0.02] animate-pulse pointer-events-none" />
          <div className="absolute inset-0 rounded-[2.5rem] border border-white/5 shadow-inner pointer-events-none" />
        </div>

        <div className="space-y-8">
          {/* Ultra-Glass Password Field */}
          <div className="relative group">
            <div className="absolute left-5 top-1/2 -translate-y-1/2 z-20">
              <KeyRound className={cn(
                "w-5 h-5 transition-colors duration-500",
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
                "h-16 pl-14 pr-4 bg-white/[0.03] backdrop-blur-3xl border-white/10 rounded-[1.25rem] text-white placeholder:text-white/10 focus-visible:ring-0 focus-visible:ring-offset-0 text-center tracking-[0.25em] font-mono transition-all duration-500 shadow-2xl",
                error ? "border-destructive ring-1 ring-destructive" : "focus:border-white/30"
              )}
            />
          </div>

          <Button 
            onClick={handleAuth}
            disabled={!password || isVerifying}
            className="w-full h-16 bg-white/5 backdrop-blur-xl border border-white/10 hover:bg-white/10 text-white font-bold rounded-[1.25rem] shadow-2xl transition-all active:scale-95 disabled:opacity-50"
          >
            {isVerifying ? "Verifying..." : "Verify Identity"}
          </Button>
        </div>

        <footer className="mt-16 flex flex-col items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => router.push('/')}
            className="text-foreground/20 hover:text-white gap-2 text-[10px] uppercase tracking-[0.5em] font-bold transition-all hover:tracking-[0.6em]"
          >
            <ArrowLeft className="w-3 h-3" />
            Back
          </Button>
        </footer>
      </div>
    </main>
  );
}
