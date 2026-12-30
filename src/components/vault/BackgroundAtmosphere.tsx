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
  const stars = useMemo(() => Array.from({ length: 50 }).map(() => ({
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 8}s`,
    opacity: 0.5 + Math.random() * 0.5
  })), []);

  const particleList = useMemo(() => Array.from({ length: 70 }).map(() => ({
    left: `${Math.random() * 100}%`,
    size: Math.random() * 3 + 1,
    duration: `${15 + Math.random() * 15}s`,
    delay: `${Math.random() * -25}s`,
    opacity: 0.4 + Math.random() * 0.4
  })), []);

  const dropletUnits = useMemo(() => Array.from({ length: 12 }).map(() => ({
    top: `${Math.random() * 80 + 10}%`,
    left: `${Math.random() * 90 + 5}%`,
    delay: `${Math.random() * 5}s`
  })), []);

  const smokeFormations = useMemo(() => Array.from({ length: 6 }).map(() => ({
    top: `${Math.random() * 60}%`,
    left: `${Math.random() * 60}%`,
    delay: `${Math.random() * -15}s`
  })), []);

  const liquidRibbons = useMemo(() => Array.from({ length: 5 }).map((_, i) => ({
    top: `${10 + (i * 15)}%`,
    delay: `${i * -5}s`,
    opacity: 0.8 - (i * 0.1)
  })), []);

  const auroraCurtains = useMemo(() => Array.from({ length: 7 }).map((_, i) => ({
    left: `${5 + (i * 13)}%`,
    delay: `${i * -3.5}s`,
    height: `${115 + (Math.random() * 20)}%`,
    opacity: 0.35 + (Math.random() * 0.2)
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
          <div className="nebula-gas" style={{ top: '-10%', left: '-10%' }} />
          <div className="nebula-gas" style={{ bottom: '-10%', right: '-10%', animationDelay: '-20s' }} />
          <div className="nebula-gas" style={{ top: '40%', left: '30%', width: '70vw', opacity: 0.15, animationDelay: '-10s' }} />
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

      {/* 7. Caustics (REDESIGNED High-Fidelity Cellular Refraction) */}
      {style === 'caustics' && (
        <div className="absolute inset-0 bg-[#00081a]">
          {/* Subtle color wash that pulls in the current primary color accent */}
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