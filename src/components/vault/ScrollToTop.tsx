"use client";

import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * A floating "Scroll to Top" button with a Liquid Glass appearance.
 * Positioned sticky at the top-middle of the active content area.
 * Transitions smoothly between visible and hidden states.
 */
export function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      // Show button after scrolling down 400px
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

  return (
    <div 
      className={cn(
        "sticky top-6 z-[100] w-full flex justify-center pointer-events-none transition-all duration-500 ease-in-out h-0",
        isVisible 
          ? "opacity-100 translate-y-0" 
          : "opacity-0 -translate-y-8"
      )}
    >
      <Button
        onClick={scrollToTop}
        size="icon"
        className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-black/60 backdrop-blur-xl border border-white/10 text-white shadow-2xl transition-all duration-300 pointer-events-auto active:scale-95"
        aria-label="Scroll to top"
      >
        <ArrowUp className="w-6 h-6" />
      </Button>
    </div>
  );
}
