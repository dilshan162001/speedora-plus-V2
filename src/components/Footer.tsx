export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/[0.06] bg-[#05081d]/90">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
        {/* Branding */}
        <div className="flex flex-col items-center sm:items-start">
          <div className="flex items-center gap-0.5 font-[family-name:var(--font-display)] text-lg font-extrabold tracking-[0.06em] text-white">
            <span>SPEED</span>
            <span className="relative inline-flex items-center justify-center">
              O
              <span className="absolute h-1 w-1 rotate-45 bg-[#f45b69]" />
            </span>
            <span>RA</span>
            <span className="ml-2 text-[11px] font-bold tracking-[0.22em] text-slate-400">
              PLUS
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Powered by Cloudflare browser-based speed diagnostics.
          </p>
        </div>

        {/* Navigation Links */}
        <nav
          className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-slate-400"
          aria-label="Footer"
        >
          <a href="#speed-test" className="transition-colors hover:text-white">
            Speed Test
          </a>
          <a href="#results" className="transition-colors hover:text-white">
            Results
          </a>
          <a href="#suitability" className="transition-colors hover:text-white">
            Connection Guide
          </a>
          <a href="#metrics-info" className="transition-colors hover:text-white">
            Metrics Explained
          </a>
        </nav>

        {/* Copyright */}
        <p className="text-xs text-slate-500">
          © 2026 Speedora Plus. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
