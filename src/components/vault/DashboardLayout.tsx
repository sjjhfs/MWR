"use client";

/**
 * DEPRECATED: This component logic has been moved to a persistent Next.js layout 
 * at src/app/dashboard/layout.tsx to ensure UI shell and scroll stability.
 * It remains as a simple wrapper to maintain backward compatibility with page imports.
 */
export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
