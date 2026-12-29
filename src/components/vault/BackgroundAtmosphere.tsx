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
 * This component has been enhanced to provide visible, recognizable visual characteristics for all 8 presets.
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

  // Performance-optimized element pools
  const stars = useMemo(() => Array.from({ length: 60 }).map(() => ({
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
    size: Math.random() * 2 + 1,
    delay: `${Math.random() * 5}s`,
    opacity: 0.2 + Math.random() * 0.6
  })), []);

  const particleList = useMemo(() => Array.from({ length: 40 }).map(() => ({
    left: `${Math.random() * 100}%`,
    size: Math.random() * 4 + 2,
    duration: `${15 + Math.random() * 20}s`,
    delay: `${Math.random() * -30}s`,
    opacity: 0.1 + Math.random() * 0.3
  })), []);

  const ripplePoints = useMemo(() => [
    { top: '25%', left: '20%', delay: '0s' },
    { top: '65%', left: '75%', delay: '2s' },
    { top: '40%', left: '50%', delay: '4s' },
    { top: '80%', left: '25%', delay: '1s' },
  ], []);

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
      {/* Aura: Diffused ambient glow */}
      {style === 'aura' && (
        <>
          <div className="aura-blob aura-1" />
          <div className="aura-blob aura-2" />
          <div className="aura-blob aura-3" />
          <div className="aura-blob aura-4" />
          <div className="aura-blob aura-5" />
        </>
      )}

      {/* Droplet: Water surface with visible ripples */}
      {style === 'droplet' && (
        <div className="absolute inset-0">
          {ripplePoints.map((point, i) => (
            <div key={i} className="droplet-point" style={{ top: point.top, left: point.left }}>
              <div className="droplet-ripple ripple-1" style={{ animationDelay: point.delay }} />
              <div className="droplet-ripple ripple-2" style={{ animationDelay: point.delay }} />
              <div className="droplet-ripple ripple-3" style={{ animationDelay: point.delay }} />
            </div>
          ))}
        </div>
      )}

      {/* Liquid Flow: Translucent flowing fluid */}
      {style === 'liquid-flow' && (
        <>
          <div className="liquid-shape" style={{ width: '80vw', height: '80vw', top: '-10%', left: '-10%', opacity: 0.3 }} />
          <div className="liquid-shape" style={{ width: '90vw', height: '90vw', bottom: '-20%', right: '-10%', animationDelay: '-10s', opacity: 0.2 }} />
        </>
      )}

      {/* Aurora: Flowing light curtains */}
      {style === 'aurora' && (
        <div className="absolute inset-0 overflow-hidden">
          <div className="aurora-curtain" style={{ opacity: 0.6 }} />
          <div className="aurora-curtain" style={{ animationDelay: '-7s', opacity: 0.4, top: '-10%', animationDuration: '20s' }} />
        </div>
      )}

      {/* Nebula: Cosmic cloud formations with stars */}
      {style === 'nebula' && (
        <>
          <div className="nebula-gas" style={{ top: '-20%', left: '-10%', background: 'radial-gradient(circle, hsl(var(--primary) / 0.2) 0%, transparent 70%)' }} />
          <div className="nebula-gas" style={{ bottom: '-20%', right: '-10%', animationDelay: '-15s', background: 'radial-gradient(circle, hsl(var(--secondary) / 0.15) 0%, transparent 70%)' }} />
          {stars.map((star, i) => (
            <div 
              key={i} 
              className="star-point animate-pulse" 
              style={{ 
                top: star.top, 
                left: star.left, 
                width: `${star.size}px`, 
                height: `${star.size}px`, 
                animationDelay: star.delay,
                opacity: star.opacity
              }} 
            />
          ))}
        </>
      )}

      {/* Particles: Floating luminous points */}
      {style === 'particles' && (
        <>
          {particleList.map((p, i) => (
            <div 
              key={i} 
              className="particle-item" 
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

      {/* Caustics: Underwater light refraction */}
      {style === 'caustics' && (
        <div className="absolute inset-0 bg-[#000510]">
          <div className="caustics-layer" />
          <div className="caustics-layer" style={{ animationDelay: '-4s', opacity: 0.5, transform: 'scale(1.2) rotate(15deg)' }} />
        </div>
      )}

      {/* Smoke: Organic translucent wisps */}
      {style === 'smoke' && (
        <>
          <div className="smoke-wisp" style={{ top: '-10%', left: '-10%' }} />
          <div className="smoke-wisp" style={{ bottom: '-10%', right: '-10%', animationDelay: '-12s' }} />
          <div className="smoke-wisp" style={{ top: '30%', left: '30%', width: '60vw', height: '60vw', animationDuration: '45s' }} />
        </>
      )}
    </div>
  );
}
