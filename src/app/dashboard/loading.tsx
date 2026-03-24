'use client';

import { Loader2 } from 'lucide-react';

/**
 * Global loading screen for dashboard route transitions.
 * Provides a high-quality transparent glass-blur effect and custom spinner.
 */
export default function DashboardLoading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/10 backdrop-blur-md pointer-events-none transition-all duration-500">
      <div className="flex flex-col items-center gap-6">
        <div className="relative">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2.5 h-2.5 bg-primary rounded-full animate-ping" />
          </div>
        </div>
      </div>
    </div>
  );
}
