"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Gauge,
  BarChart3,
  CheckCircle2,
  BookOpen,
  Moon,
  Sun,
  Menu,
  X,
} from "lucide-react";

const NAV_LINKS = [
  { href: "#speed-test", label: "Speed Test", icon: Gauge },
  { href: "#results", label: "Results", icon: BarChart3 },
  { href: "#suitability", label: "Connection Guide", icon: CheckCircle2 },
  { href: "#metrics-info", label: "Learn", icon: BookOpen },
];

interface NavbarProps {
  theme: "navy" | "obsidian";
  onToggleTheme: () => void;
}

export function Navbar({ theme, onToggleTheme }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#060924]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Speedora Plus Wordmark (Image 3 style) */}
        <a
          href="#speed-test"
          className="group flex flex-col leading-none focus:outline-none"
          aria-label="Speedora Plus Home"
        >
          <div className="flex items-center gap-0.5 font-[family-name:var(--font-display)] text-xl font-extrabold tracking-[0.06em] text-white sm:text-2xl">
            <span>SPEED</span>
            <span className="relative inline-flex items-center justify-center">
              O
              <span className="absolute h-1.5 w-1.5 rotate-45 bg-[#f45b69] transition-transform duration-300 group-hover:scale-125" />
            </span>
            <span>RA</span>
          </div>
          <span className="mt-0.5 text-[11px] font-bold tracking-[0.26em] text-slate-400">
            PLUS
          </span>
        </a>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-2 md:flex" aria-label="Primary">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <motion.a
                key={item.href}
                href={item.href}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                className="group flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <Icon className="h-4 w-4 text-slate-400 transition-colors group-hover:text-[#f45b69]" />
                <span>{item.label}</span>
              </motion.a>
            );
          })}
        </nav>

        {/* Right Controls: Theme Toggle & Mobile Menu Button */}
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            onClick={onToggleTheme}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            aria-label={
              theme === "navy"
                ? "Switch to Obsidian Dark theme"
                : "Switch to Midnight Navy theme"
            }
            title={
              theme === "navy"
                ? "Obsidian Dark mode"
                : "Midnight Navy mode"
            }
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-200 transition-colors hover:border-[#f45b69]/40 hover:text-white"
          >
            {theme === "navy" ? (
              <Moon className="h-4.5 w-4.5" />
            ) : (
              <Sun className="h-4.5 w-4.5 text-[#f45b69]" />
            )}
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-200 md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-white/[0.06] bg-[#070b29]/95 md:hidden"
          >
            <nav className="flex flex-col gap-1 px-4 py-3" aria-label="Mobile">
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    <Icon className="h-4 w-4 text-[#f45b69]" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
