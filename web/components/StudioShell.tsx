"use client";

import { Header } from "./Header";
import { Hills } from "./Hills";
import { SiteFooter } from "./SiteFooter";

/**
 * Shared paper-and-ink frame for the quiz studio pages (library, editor,
 * host setup and solo practice). The global phase-1 header keeps navigation,
 * language and account controls identical across the whole site while this
 * shell allows a wider workspace than the auth cards.
 */
export function StudioShell({
  children,
  narrow = false,
}: {
  children: React.ReactNode;
  narrow?: boolean;
}) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="sun-disc room-sun" />
      </div>
      <Hills />

      <Header className="shell-header" />

      <main
        className={`studio-main relative z-10 mx-auto w-full flex-1 px-4 pb-16 pt-5 sm:px-8 sm:pt-7 ${
          narrow ? "max-w-2xl" : "max-w-6xl"
        }`}
      >
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}
