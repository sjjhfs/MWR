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
    delay: `${Math.random() * 5}s`,
    opacity: 0.4 + Math.random() * 0.6
  })), []);

  const particleList = useMemo(() => Array.from({ length: 70 }).map(() => ({
    left: `${Math.random() * 100}%`,
    size: Math.random() * 3 + 1,
    duration: `${15 + Math.random() * 10}s`,
    delay: `${Math.random() * -20}s`,
    opacity: 0.3 + Math.random() * 0.4
  })), []);

  const dropletUnits = useMemo(() => Array.from({ length: 12 }).map(() => ({
    top: `${Math.random() * 80 + 5}%`,
    left: `${Math.random() * 90 + 5}%`,
    delay: `${Math.random() * 4}s`
  })), []);

  const smokeFormations = useMemo(() => Array.from({ length: 6 }).map(() => ({
    top: `${Math.random() * 60}%`,
    left: `${Math.random() * 60}%`,
    delay: `${Math.random() * -10}s`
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

      {/* 3. Liquid Flow */}
      {style === 'liquid-flow' && (
        <div className="absolute inset-0 overflow-hidden">
          <div className="liquid-ribbon" style={{ top: '15%', animationDelay: '0s' }}><div className="ribbon-line" /></div>
          <div className="liquid-ribbon" style={{ top: '45%', animationDelay: '-5s', opacity: 0.7 }}><div className="ribbon-line" /></div>
          <div className="liquid-ribbon" style={{ top: '70%', animationDelay: '-12s', opacity: 0.6 }}><div className="ribbon-line" /></div>
        </div>
      )}

      {/* 4. Aurora */}
      {style === 'aurora' && (
        <div className="absolute inset-0 overflow-hidden">
          <div className="aurora-curtain-unit" style={{ left: '5%', animationDelay: '0s' }} />
          <div className="aurora-curtain-unit" style={{ left: '30%', animationDelay: '-4s', height: '110%' }} />
          <div className="aurora-curtain-unit" style={{ left: '55%', animationDelay: '-8s' }} />
          <div className="aurora-curtain-unit" style={{ left: '80%', animationDelay: '-12s', height: '130%' }} />
        </div>
      )}

      {/* 5. Nebula */}
      {style === 'nebula' && (
        <>
          <div className="nebula-formation" style={{ top: '-10%', left: '-10%' }} />
          <div className="nebula-formation" style={{ bottom: '-10%', right: '-10%', animationDelay: '-15s' }} />
          <div className="nebula-formation" style={{ top: '30%', left: '20%', width: '60vw', opacity: 0.15, animationDelay: '-7s' }} />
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

      {/* 7. Caustics */}
      {style === 'caustics' && (
        <div className="absolute inset-0 bg-[#00081a]">
          <div className="caustics-mesh" />
          <div className="caustics-mesh caustics-layer-2" />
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