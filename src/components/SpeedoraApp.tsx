"use client";

import { useEffect, useRef, useState } from "react";
import { Navbar } from "./Navbar";
import { SpeedDashboard } from "./SpeedDashboard";
import { ResultsAndSuitability } from "./ResultsAndSuitability";
import { MetricsGuide } from "./MetricsGuide";
import { ServerLocationSection } from "./ServerLocationSection";
import { Footer } from "./Footer";
import { useSpeedTest } from "@/hooks/useSpeedTest";
import { useNetworkInfo } from "@/hooks/useNetworkInfo";

export function SpeedoraApp() {
  const [theme, setTheme] = useState<"navy" | "obsidian">("navy");
  const {
    phase,
    isRunning,
    progress,
    liveSpeedMbps,
    metrics,
    samples,
    error,
    startTest,
    stopTest,
  } = useSpeedTest();
  const networkInfo = useNetworkInfo();
  const { refreshEdgeLocation } = networkInfo;
  const prevPhaseRef = useRef(phase);

  useEffect(() => {
    if (
      prevPhaseRef.current !== phase &&
      (phase === "latency" || phase === "completed")
    ) {
      refreshEdgeLocation();
    }
    prevPhaseRef.current = phase;
  }, [phase, refreshEdgeLocation]);

  useEffect(() => {
    if (theme === "obsidian") {
      document.documentElement.setAttribute("data-theme", "obsidian");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "navy" ? "obsidian" : "navy"));
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar theme={theme} onToggleTheme={handleToggleTheme} />
      <main className="flex-1">
        <SpeedDashboard
          phase={phase}
          isRunning={isRunning}
          progress={progress}
          liveSpeedMbps={liveSpeedMbps}
          metrics={metrics}
          samples={samples}
          error={error}
          networkInfo={networkInfo}
          onStart={startTest}
          onStop={stopTest}
        />
        <ResultsAndSuitability
          phase={phase}
          isRunning={isRunning}
          metrics={metrics}
          samples={samples}
          onRetest={startTest}
        />
        <MetricsGuide />
        <ServerLocationSection networkInfo={networkInfo} />
      </main>
      <Footer />
    </div>
  );
}
