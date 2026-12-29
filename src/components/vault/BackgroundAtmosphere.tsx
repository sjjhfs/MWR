'use client';

import { useEffect, useState, useMemo } from 'react';
import { cn } from '@/lib/utils';

export type BackgroundStyle = 'aura' | 'droplet' | 'liquid-flow' | 'aurora' | 'nebula' | 'particles' | 'caustics' | 'smoke';

interface BackgroundAtmosphereProps {
  forcedStyle?: BackgroundStyle;
  className?: string;
}

/**
 * Global Background Atmosphere Component
 * Renders high-fidelity animated backgrounds based on user preference or forced preview style.
 */
export function BackgroundAtmosphere({ forcedStyle, className }: BackgroundAtmosphereProps) {
  const [style, setStyle] = useState<BackgroundStyle>('aura');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (forcedStyle) {
      setStyle(forcedStyle);
      return;
    }

    const saved = localStorage.getItem('mwr_bg_style') as BackgroundStyle;
    if (saved) setStyle(saved);

    const handleStyleChange = () => {
      const current = localStorage.getItem('mwr_bg_style') as BackgroundStyle;
      if (current) setStyle(current);
    };

    window.addEventListener('storage', handleStyleChange);
    window.addEventListener('mwr_bg_change', handleStyleChange as any);

    return () => {
      window.removeEventListener('storage', handleStyleChange);
      window.removeEventListener('mwr_bg_change', handleStyleChange as any);
    };
  }, [forcedStyle]);

  // Performance Optimization: Render fewer elements for certain effects
  const particles = useMemo(() => Array.from({ length: 25 }), []);
  const ripples = useMemo(() => Array.from({ length: 5 }), []);

  if (!mounted) return null;

  return (
    <div 
      className={cn(
        "atmosphere-container pointer-events-none transition-opacity duration-1000",
        forcedStyle ? "absolute" : "fixed",
        className
      )} 
      aria-hidden="true"
    >
      {/* Aura: Original dynamic blobs */}
      {style === 'aura' && (
        <>
          <div className="aura-blob aura-1" />
          <div className="aura-blob aura-2" />
          <div className="aura-blob aura-3" />
        </>
      )}

      {/* Droplet: Concentric ripples */}
      {style === 'droplet' && (
        <div className="absolute inset-0 flex items-center justify-center">
          {ripples.map((_, i) => (
            <div 
              key={i} 
              className="droplet-ripple" 
              style={{ animationDelay: `${i * 1.5}s`, left: `${20 + i * 15}%`, top: `${15 + i * 20}%` }} 
            />
          ))}
          <div className="droplet-ripple" style={{ animationDelay: '3s', left: '70%', top: '60%' }} />
        </div>
      )}

      {/* Liquid Flow: Slow organic blobs */}
      {style === 'liquid-flow' && (
        <>
          <div className="aura-blob aura-1" style={{ width: '100vw', height: '100vw', opacity: 0.2, animationDuration: '40s' }} />
          <div className="aura-blob aura-2" style={{ width: '120vw', height: '120vw', opacity: 0.2, animationDuration: '60s' }} />
        </>
      )}

      {/* Aurora: Flowing curtains */}
      {style === 'aurora' && (
        <>
          <div className="aurora-curtain" />
          <div className="aurora-curtain" style={{ animationDelay: '-7s', opacity: 0.5 }} />
        </>
      )}

      {/* Nebula: Cosmic clouds */}
      {style === 'nebula' && (
        <>
          <div className="nebula-cloud" style={{ top: '-10%', left: '-10%' }} />
          <div className="nebula-cloud" style={{ bottom: '-10%', right: '-10%', animationDelay: '-20s', opacity: 0.6 }} />
          {/* Subtle star particles */}
          {particles.slice(0, 15).map((_, i) => (
            <div 
              key={i} 
              className="absolute w-0.5 h-0.5 bg-white/20 rounded-full" 
              style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}
            />
          ))}
        </>
      )}

      {/* Particles: Rising floating dots */}
      {style === 'particles' && (
        <>
          {particles.map((_, i) => (
            <div 
              key={i} 
              className="particle-dot" 
              style={{ 
                left: `${Math.random() * 100}%`, 
                animationDuration: `${10 + Math.random() * 20}s`,
                animationDelay: `${Math.random() * -20}s`,
                opacity: 0.1 + Math.random() * 0.4
              }} 
            />
          ))}
        </>
      )}

      {/* Caustics: Underwater reflections */}
      {style === 'caustics' && (
        <div className="caustics-pattern" />
      )}

      {/* Smoke: Translucent drifting clouds */}
      {style === 'smoke' && (
        <>
          <div className="smoke-cloud" style={{ top: '0', left: '0' }} />
          <div className="smoke-cloud" style={{ bottom: '0', right: '0', animationDelay: '-15s' }} />
        </>
      )}
    </div>
  );
}
