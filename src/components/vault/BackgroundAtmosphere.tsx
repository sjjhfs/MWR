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
 * Redesigned to ensure all 8 presets are visually rich, distinct, and recognizable.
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
  const stars = useMemo(() => Array.from({ length: 80 }).map(() => ({
    top: `${Math.random() * 100}%`,
    left: `${Math.random() * 100}%`,
    size: Math.random() * 2 + 1,
    delay: `${Math.random() * 5}s`,
    opacity: 0.3 + Math.random() * 0.7
  })), []);

  const particleList = useMemo(() => Array.from({ length: 50 }).map(() => ({
    left: `${Math.random() * 100}%`,
    size: Math.random() * 5 + 2,
    duration: `${12 + Math.random() * 15}s`,
    delay: `${Math.random() * -25}s`,
    opacity: 0.2 + Math.random() * 0.4
  })), []);

  const ripplePoints = useMemo(() => [
    { top: '20%', left: '15%', delay: '0s' },
    { top: '70%', left: '80%', delay: '1.5s' },
    { top: '45%', left: '50%', delay: '3.2s' },
    { top: '85%', left: '20%', delay: '0.8s' },
    { top: '15%', left: '75%', delay: '2.4s' },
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
      {/* Aura: Signature Ambient Glow */}
      {style === 'aura' && (
        <>
          <div className="aura-blob aura-1" />
          <div className="aura-blob aura-2" />
          <div className="aura-blob aura-3" />
          <div className="aura-blob aura-4" />
          <div className="aura-blob aura-5" />
        </>
      )}

      {/* Droplet: Water Surface with Concentric Ripples */}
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

      {/* Liquid Flow: Iridescent Glass Ribbons (Matching Reference) */}
      {style === 'liquid-flow' && (
        <div className="absolute inset-0 overflow-hidden bg-blue-900/5">
          <div className="liquid-glass-ribbon ribbon-1" />
          <div className="liquid-glass-ribbon ribbon-2" />
          <div className="liquid-glass-ribbon ribbon-3" />
          <div className="absolute inset-0 backdrop-blur-[20px] opacity-30" />
        </div>
      )}

      {/* Aurora: Flowing Borealis Light Curtains */}
      {style === 'aurora' && (
        <div className="absolute inset-0 overflow-hidden">
          <div className="aurora-curtain" style={{ opacity: 0.7 }} />
          <div className="aurora-curtain" style={{ animationDelay: '-6s', opacity: 0.5, top: '-5%', animationDuration: '22s' }} />
          <div className="aurora-curtain" style={{ animationDelay: '-12s', opacity: 0.4, top: '5%', animationDuration: '28s' }} />
        </div>
      )}

      {/* Nebula: Shifting Cosmic Clouds & Starfield */}
      {style === 'nebula' && (
        <>
          <div className="nebula-gas" style={{ top: '-15%', left: '-5%', background: 'radial-gradient(circle, hsl(var(--primary) / 0.25) 0%, transparent 75%)' }} />
          <div className="nebula-gas" style={{ bottom: '-15%', right: '-5%', animationDelay: '-20s', background: 'radial-gradient(circle, hsl(var(--secondary) / 0.2) 0%, transparent 75%)' }} />
          <div className="nebula-gas" style={{ top: '30%', left: '40%', animationDelay: '-10s', background: 'radial-gradient(circle, hsl(var(--accent) / 0.15) 0%, transparent 70%)' }} />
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

      {/* Particles: Multi-layered Floating Elements */}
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

      {/* Caustics: Dynamic Underwater Light Refraction */}
      {style === 'caustics' && (
        <div className="absolute inset-0 bg-[#00081a]">
          <div className="caustics-layer" />
          <div className="caustics-layer" style={{ animationDelay: '-5s', opacity: 0.6, transform: 'scale(1.25) rotate(12deg)' }} />
          <div className="caustics-layer" style={{ animationDelay: '-2s', opacity: 0.4, transform: 'scale(1.1) rotate(-8deg)', animationDuration: '14s' }} />
        </div>
      )}

      {/* Smoke: Swirling Organic Translucent Wisps */}
      {style === 'smoke' && (
        <>
          <div className="smoke-wisp" style={{ top: '-15%', left: '-15%' }} />
          <div className="smoke-wisp" style={{ bottom: '-15%', right: '-15%', animationDelay: '-15s' }} />
          <div className="smoke-wisp" style={{ top: '25%', left: '30%', width: '70vw', height: '70vw', animationDuration: '40s', animationDelay: '-5s' }} />
          <div className="smoke-wisp" style={{ bottom: '20%', left: '10%', width: '50vw', height: '50vw', animationDuration: '35s', animationDelay: '-10s', opacity: 0.2 }} />
        </>
      )}
    </div>
  );
}