
"use client";

import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useSidebar } from '@/components/ui/sidebar';

/**
 * A floating "Scroll to Top" button with a Liquid Glass appearance.
 * Positioned fixed at the top-middle of the active content area (workspace).
 * Transitions smoothly between visible and hidden states.
 * Adjusts its horizontal center dynamically based on the sidebar's state.
 */
export function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const { state, isMobile } = useSidebar();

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

  // Standard Sidebar widths (matching sidebar.tsx variables)
  // The Sidebar uses collapsible="offcanvas" by default in the vault, 
  // which means its width is 0px when closed/minimized in the layout flow.
  const SIDEBAR_WIDTH_PX = 256; // 16rem
  const SIDEBAR_WIDTH_ICON_PX = 0; 

  // Calculate current horizontal offset of the sidebar to center the button in the workspace
  const sidebarOffset = isMobile ? 0 : (state === 'expanded' ? SIDEBAR_WIDTH_PX : SIDEBAR_WIDTH_ICON_PX);

  return (
    <div 
      className={cn(
        "fixed top-6 z-[100] pointer-events-none transition-all duration-500 ease-in-out",
        isVisible 
          ? "opacity-100 translate-y-0" 
          : "opacity-0 -translate-y-8"
      )}
      style={{
        left: `calc(${sidebarOffset}px + (100% - ${sidebarOffset}px) / 2)`,
        transform: 'translateX(-50%)'
      }}
    >
      <Button
        onClick={scrollToTop}
        size="icon"
        // Overriding hover styles to keep appearance stable, while maintaining active feedback.
        // The hover styles match the base styles to prevent any visual shifts on mouseover.
        className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-black/60 backdrop-blur-xl border border-white/10 text-white shadow-2xl transition-all duration-300 pointer-events-auto active:scale-95 hover:bg-black/60 hover:text-white hover:border-white/10"
        aria-label="Scroll to top"
      >
        <ArrowUp className="w-6 h-6" />
      </Button>
    </div>
  );
}
