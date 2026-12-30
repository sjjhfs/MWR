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
 * Renders high-fidelity animated backgrounds with clearly defined shapes and elements.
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

  // Visual Element Pools
  const stars = useMemo(() => Array.from({ length: 60 }).map(() => ({
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 5}s`,
    opacity: 0.4 + Math.random() * 0.6
  })), []);

  const particleList = useMemo(() => Array.from({ length: 80 }).map(() => ({
    left: `${Math.random() * 100}%`,
    size: Math.random() * 3.5 + 1,
    duration: `${14 + Math.random() * 12}s`,
    delay: `${Math.random() * -20}s`,
    opacity: 0.3 + Math.random() * 0.5
  })), []);

  const dropletUnits = useMemo(() => Array.from({ length: 14 }).map(() => ({
    top: `${Math.random() * 85 + 5}%`,
    left: `${Math.random() * 95 + 2}%`,
    delay: `${Math.random() * 5}s`
  })), []);

  const smokeFormations = useMemo(() => Array.from({ length: 7 }).map(() => ({
    top: `${Math.random() * 65}%`,
    left: `${Math.random() * 65}%`,
    delay: `${Math.random() * -12}s`
  })), []);

  // Multi-layer ribbons for Liquid Flow
  const liquidRibbons = useMemo(() => Array.from({ length: 6 }).map((_, i) => ({
    top: `${15 + (i * 12)}%`,
    delay: `${i * -4.5}s`,
    opacity: 0.8 - (i * 0.1)
  })), []);

  // High-density curtains for Aurora
  const auroraCurtains = useMemo(() => Array.from({ length: 8 }).map((_, i) => ({
    left: `${5 + (i * 11.5)}%`,
    delay: `${i * -3}s`,
    height: `${110 + (Math.random() * 25)}%`,
    opacity: 0.3 + (Math.random() * 0.2)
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
        </>
      )}

      {/* 2. Droplet */}
      {style === 'droplet' && (
        <div className="absolute inset-0">
          {dropletUnits.map((unit, i) => (
            <div key={i} className="droplet-unit" style={{ top: unit.top, left: unit.left }}>
              <div className="droplet-visual" style={{ animationDelay: unit.delay }} />
              <div className="droplet-ripple-fx" style={{ animationDelay: unit.delay }} />
            </div>
          ))}
        </div>
      )}

      {/* 3. Liquid Flow (Enhanced Layers) */}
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
              <div className="ribbon-line" />
            </div>
          ))}
        </div>
      )}

      {/* 4. Aurora (High-Density) */}
      {style === 'aurora' && (
        <div className="absolute inset-0 overflow-hidden">
          {auroraCurtains.map((curtain, i) => (
            <div 
              key={i} 
              className="aurora-curtain-unit" 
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
          <div className="nebula-formation" style={{ top: '-15%', left: '-15%' }} />
          <div className="nebula-formation" style={{ bottom: '-15%', right: '-15%', animationDelay: '-18s' }} />
          <div className="nebula-formation" style={{ top: '35%', left: '25%', width: '65vw', opacity: 0.18, animationDelay: '-9s' }} />
          {stars.map((star, i) => (
            <div 
              key={i} 
              className="star-sharp animate-pulse" 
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
              className="particle-sharp" 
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

      {/* 7. Caustics (Redesigned Light Refraction) */}
      {style === 'caustics' && (
        <div className="absolute inset-0 bg-[#00081a]">
          {/* Subtle color wash to pull in the vault's primary theme color */}
          <div className="absolute inset-0 opacity-20 bg-gradient-to-br from-primary to-accent" />
          <div className="caustics-mesh" />
          <div className="caustics-mesh caustics-layer-2" />
          <div className="caustics-mesh caustics-layer-3" />
          <div className="caustics-mesh caustics-layer-4" />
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