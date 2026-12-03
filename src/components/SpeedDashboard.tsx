"use client";

import { motion } from "framer-motion";
import {
  Wifi,
  Globe,
  Server,
  Monitor,
  CloudDownload,
  CloudUpload,
  Activity,
  Waves,
  AlertTriangle,
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area } from "recharts";
import { Speedometer } from "./Speedometer";
import type { ClientNetworkInfo } from "@/hooks/useNetworkInfo";
import type { SpeedSample, SpeedTestMetrics, TestPhase } from "@/lib/speedtest";

interface SpeedDashboardProps {
  phase: TestPhase;
  isRunning: boolean;
  progress: number;
  liveSpeedMbps: number;
  metrics: SpeedTestMetrics;
  samples: SpeedSample[];
  error: string | null;
  networkInfo: ClientNetworkInfo;
  onStart: () => void;
  onStop: () => void;
}

export function SpeedDashboard({
  phase,
  isRunning,
  progress,
  liveSpeedMbps,
  metrics,
  samples,
  error,
  networkInfo,
  onStart,
  onStop,
}: SpeedDashboardProps) {
  const sparkData =
    samples.length > 0
      ? samples.map((s) => ({
          idx: s.index,
          val: s.downloadMbps ?? s.uploadMbps ?? 0,
        }))
      : [
          { idx: 1, val: 0 },
          { idx: 2, val: 0 },
          { idx: 3, val: 0 },
        ];

  const metaItems = [
    {
      icon: Wifi,
      value: networkInfo.ip,
      label: "IP Address",
      mono: true,
    },
    {
      icon: Globe,
      value: networkInfo.connectionType,
      label: "Connection",
    },
    {
      icon: Server,
      value: networkInfo.isp,
      label: "Provider",
    },
    {
      icon: Monitor,
      value: networkInfo.os,
      label: "OS",
    },
  ];

  const metricCards = [
    {
      id: "download",
      label: "Download",
      value: metrics.downloadMbps !== null ? metrics.downloadMbps.toFixed(1) : "--",
      unit: "Mbps",
      icon: CloudDownload,
      active: phase === "download",
      accent: "text-[#f45b69]",
    },
    {
      id: "upload",
      label: "Upload",
      value: metrics.uploadMbps !== null ? metrics.uploadMbps.toFixed(1) : "--",
      unit: "Mbps",
      icon: CloudUpload,
      active: phase === "upload",
      accent: "text-[#38bdf8]",
    },
    {
      id: "ping",
      label: "Ping",
      value: metrics.pingMs !== null ? metrics.pingMs.toFixed(1) : "--",
      unit: "ms",
      icon: Activity,
      active: phase === "latency",
      accent: "text-[#f45b69]",
    },
    {
      id: "jitter",
      label: "Jitter",
      value: metrics.jitterMs !== null ? metrics.jitterMs.toFixed(1) : "--",
      unit: "ms",
      icon: Waves,
      active: phase === "latency",
      accent: "text-indigo-400",
    },
  ];

  return (
    <section
      id="speed-test"
      className="relative overflow-hidden py-10 sm:py-14 lg:py-16"
    >
      {/* Ambient Radial Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-55 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(244,91,105,0.12) 0%, rgba(21,28,84,0.45) 45%, transparent 75%)",
        }}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-8 text-center lg:mb-10"
        >
          <h1 className="text-2xl font-semibold tracking-[0.18em] text-white uppercase sm:text-3xl">
            SPEED TEST
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
            Real-time browser diagnostics powered by Cloudflare&apos;s global edge
            network.
          </p>
        </motion.div>

        {/* Error Banner */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="mx-auto mb-8 flex max-w-2xl items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="font-semibold">Speed test interrupted</p>
              <p className="mt-0.5 text-xs text-amber-200/80">{error}</p>
            </div>
          </motion.div>
        )}

        {/* 3-Column Dashboard Grid (Image 1 Layout) */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-6">
          {/* Left Column: Connection Metadata + Mini Waveform */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="order-2 flex flex-col justify-between gap-6 lg:order-1 lg:col-span-3"
          >
            <div className="space-y-5">
              {metaItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-start gap-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#f45b69]/25 bg-[#121742]/90 text-[#f45b69]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-medium text-slate-100 ${
                          item.mono ? "font-[family-name:var(--font-mono)]" : ""
                        }`}
                        title={item.value}
                      >
                        {item.value}
                      </p>
                      <p className="text-xs text-slate-400">{item.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom-Left Live Sparkline (Image 1) */}
            <div className="speedora-card rounded-2xl p-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">
                  {networkInfo.isp}
                </span>
                <span className="text-[11px] text-slate-400">
                  Edge: {networkInfo.colo}
                </span>
              </div>
              <div className="h-14 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkData}>
                    <defs>
                      <linearGradient id="sparkCoral" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f45b69" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="#f45b69" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="val"
                      stroke="#f45b69"
                      strokeWidth={2}
                      fill="url(#sparkCoral)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {samples.length > 0
                  ? `${samples.length} live throughput samples`
                  : "Live throughput waveform"}
              </p>
            </div>
          </motion.div>

          {/* Center Column: Circular Speedometer */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="order-1 flex justify-center lg:order-2 lg:col-span-6"
          >
            <Speedometer
              phase={phase}
              isRunning={isRunning}
              liveSpeedMbps={liveSpeedMbps}
              pingMs={metrics.pingMs}
              progress={progress}
              isp={networkInfo.isp}
              ip={networkInfo.ip}
              onStart={onStart}
              onStop={onStop}
            />
          </motion.div>

          {/* Right Column: Stacked Metric Cards (Download, Upload, Ping, Jitter) */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="order-3 grid grid-cols-2 gap-3.5 lg:col-span-3 lg:grid-cols-1"
          >
            {metricCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.id}
                  className={`speedora-card flex flex-col items-center justify-center rounded-2xl px-5 py-4 text-center transition-all duration-300 ${
                    card.active
                      ? "border-[#f45b69]/50 shadow-[0_0_24px_rgba(244,91,105,0.16)]"
                      : "hover:border-white/15"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <Icon className={`h-3.5 w-3.5 ${card.accent}`} />
                    <span>{card.label}</span>
                  </div>
                  <div className="mt-1.5 text-3xl font-bold tracking-tight text-white tabular-nums">
                    {card.value}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                    {card.unit}
                  </div>
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
