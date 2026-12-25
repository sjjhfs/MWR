"use client";

import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSidebar } from '@/components/ui/sidebar';

/**
 * A floating "Scroll to Top" button with a Liquid Glass appearance.
 * Positioned at a fixed Y level relative to the entire screen,
 * and dynamically centered horizontally within the main content area.
 */
export function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const { state, isMobile } = useSidebar();

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 400) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  // Calculate the horizontal offset based on the sidebar's current width
  // 16rem = expanded, 3rem = collapsed (icon view)
  const leftOffset = isMobile ? '0px' : (state === 'expanded' ? '16rem' : '3rem');

  return (
    <div 
      className={cn(
        "fixed top-24 z-[100] flex justify-center pointer-events-none transition-all duration-500 ease-in-out",
        isVisible 
          ? "opacity-100 translate-y-0" 
          : "opacity-0 -translate-y-8"
      )}
      style={{ 
        left: leftOffset, 
        right: 0 
      }}
    >
      <Button
        onClick={scrollToTop}
        size="icon"
        className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-black/60 backdrop-blur-xl border border-white/10 hover:border-primary/50 text-white hover:text-primary shadow-2xl hover:scale-110 active:scale-90 transition-all duration-300 pointer-events-auto"
        aria-label="Scroll to top"
      >
        <ArrowUp className="w-6 h-6" />
      </Button>
    </div>
  );
}
