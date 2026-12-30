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
 * Renders 8 high-fidelity animated environments with distinct layering.
 * Optimized for Dark Mode with specialized Caustics rendering.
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

  // High-Density Visual Pools
  const stars = useMemo(() => Array.from({ length: 65 }).map(() => ({
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 10}s`,
    opacity: 0.4 + Math.random() * 0.6
  })), []);

  const particleList = useMemo(() => Array.from({ length: 85 }).map(() => ({
    left: `${Math.random() * 100}%`,
    size: Math.random() * 4 + 1.5,
    duration: `${18 + Math.random() * 20}s`,
    delay: `${Math.random() * -30}s`,
    opacity: 0.5 + Math.random() * 0.4
  })), []);

  const dropletUnits = useMemo(() => Array.from({ length: 14 }).map(() => ({
    top: `${Math.random() * 85 + 5}%`,
    left: `${Math.random() * 95 + 2}%`,
    delay: `${Math.random() * 6}s`
  })), []);

  const smokeFormations = useMemo(() => Array.from({ length: 7 }).map(() => ({
    top: `${Math.random() * 70 - 10}%`,
    left: `${Math.random() * 70 - 10}%`,
    delay: `${Math.random() * -20}s`
  })), []);

  const liquidRibbons = useMemo(() => Array.from({ length: 6 }).map((_, i) => ({
    top: `${10 + (i * 12)}%`,
    delay: `${i * -6}s`,
    opacity: 0.9 - (i * 0.12)
  })), []);

  const auroraCurtains = useMemo(() => Array.from({ length: 8 }).map((_, i) => ({
    left: `${4 + (i * 12)}%`,
    delay: `${i * -4}s`,
    height: `${120 + (Math.random() * 25)}%`,
    opacity: 0.4 + (Math.random() * 0.25)
  })), []);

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
      {/* 1. Aura */}
      {style === 'aura' && (
        <>
          <div className="aura-blob aura-1" />
          <div className="aura-blob aura-2" />
          <div className="aura-blob aura-3" />
          <div className="aura-blob aura-1" style={{ top: '60%', left: '10%', animationDelay: '-10s', opacity: 0.08 }} />
        </>
      )}

      {/* 2. Droplet */}
      {style === 'droplet' && (
        <div className="absolute inset-0">
          {dropletUnits.map((unit, i) => (
            <div key={i} className="droplet-unit" style={{ top: unit.top, left: unit.left }}>
              <div className="droplet-visual" style={{ animationDelay: unit.delay }} />
              <div className="droplet-ripple" style={{ animationDelay: unit.delay }} />
              <div className="droplet-ripple droplet-ripple-2" style={{ animationDelay: unit.delay }} />
            </div>
          ))}
        </div>
      )}

      {/* 3. Liquid Flow */}
      {style === 'liquid-flow' && (
        <div className="absolute inset-0 overflow-hidden">
          {liquidRibbons.map((ribbon, i) => (
            <div 
              key={i} 
              className="liquid-ribbon" 
              style={{ 
                top: ribbon.top, 
                animationDelay: ribbon.delay, 
                opacity: ribbon.opacity 
              }}
            >
              <div className="ribbon-detail" />
            </div>
          ))}
        </div>
      )}

      {/* 4. Aurora */}
      {style === 'aurora' && (
        <div className="absolute inset-0 overflow-hidden">
          {auroraCurtains.map((curtain, i) => (
            <div 
              key={i} 
              className="aurora-curtain" 
              style={{ 
                left: curtain.left, 
                animationDelay: curtain.delay, 
                height: curtain.height,
                opacity: curtain.opacity
              }} 
            />
          ))}
        </div>
      )}

      {/* 5. Nebula */}
      {style === 'nebula' && (
        <>
          <div className="nebula-gas" style={{ top: '-15%', left: '-15%' }} />
          <div className="nebula-gas" style={{ bottom: '-15%', right: '-15%', animationDelay: '-25s' }} />
          <div className="nebula-gas" style={{ top: '45%', left: '35%', width: '75vw', opacity: 0.18, animationDelay: '-12s' }} />
          {stars.map((star, i) => (
            <div 
              key={i} 
              className="nebula-star animate-pulse" 
              style={{ 
                top: star.top, 
                left: star.left, 
                animationDelay: star.delay,
                opacity: star.opacity
              }} 
            />
          ))}
        </>
      )}

      {/* 6. Particles */}
      {style === 'particles' && (
        <>
          {particleList.map((p, i) => (
            <div 
              key={i} 
              className="particle-unit" 
              style={{ 
                left: p.left, 
                width: `${p.size}px`, 
                height: `${p.size}px`, 
                animationDuration: p.duration,
                animationDelay: p.delay,
                opacity: p.opacity
              }} 
            />
          ))}
        </>
      )}

      {/* 7. Caustics (DARK MODE OPTIMIZED) */}
      {style === 'caustics' && (
        <div className="absolute inset-0 bg-black">
          {/* Subtle color wash aligned with system theme */}
          <div className="absolute inset-0 opacity-25 bg-gradient-to-br from-primary to-accent" />
          <div className="caustics-layer" />
          <div className="caustics-layer caustics-2" />
          <div className="caustics-layer caustics-3" />
          <div className="caustics-layer caustics-4" />
        </div>
      )}

      {/* 8. Smoke */}
      {style === 'smoke' && (
        <>
          {smokeFormations.map((smoke, i) => (
            <div 
              key={i} 
              className="smoke-swirl" 
              style={{ 
                top: smoke.top, 
                left: smoke.left, 
                animationDelay: smoke.delay 
              }} 
            />
          ))}
        </>
      )}
    </div>
  );
}