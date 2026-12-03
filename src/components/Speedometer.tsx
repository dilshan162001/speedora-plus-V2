"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  CloudDownload,
  CloudUpload,
  Activity,
  RotateCw,
  Play,
  Square,
} from "lucide-react";
import type { TestPhase } from "@/lib/speedtest";

interface SpeedometerProps {
  phase: TestPhase;
  isRunning: boolean;
  liveSpeedMbps: number;
  pingMs: number | null;
  progress: number;
  isp: string;
  ip: string;
  onStart: () => void;
  onStop: () => void;
}

const START_ANGLE = 135; // bottom-left
const SWEEP_ANGLE = 270; // sweeps clockwise to bottom-right (405 deg)

function roundCoord(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: roundCoord(cx + r * Math.cos(rad)),
    y: roundCoord(cy + r * Math.sin(rad)),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
}

function chooseScaleMax(speed: number): number {
  if (speed <= 160) return 160;
  if (speed <= 320) return 320;
  if (speed <= 640) return 640;
  return 1000;
}

const ELECTRIC_STYLES = `
  @keyframes speedoraElectricFlow {
    from { stroke-dashoffset: 0; }
    to { stroke-dashoffset: -72; }
  }
  @keyframes speedoraElectricPulse {
    from { stroke-dashoffset: 0; }
    to { stroke-dashoffset: -36; }
  }
  .speedora-electric-flow {
    animation: speedoraElectricFlow 1.85s linear infinite;
  }
  .speedora-electric-pulse {
    animation: speedoraElectricPulse 1.2s linear infinite;
  }
  .speedora-electric-mask-path {
    transition: stroke-dashoffset 180ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  @media (prefers-reduced-motion: reduce) {
    .speedora-electric-flow,
    .speedora-electric-pulse {
      animation: none;
    }
    .speedora-electric-mask-path {
      transition: none;
    }
  }
`;

export function Speedometer({
  phase,
  isRunning,
  liveSpeedMbps,
  pingMs,
  progress,
  isp,
  ip,
  onStart,
  onStop,
}: SpeedometerProps) {
  const maxScale = useMemo(() => chooseScaleMax(liveSpeedMbps), [liveSpeedMbps]);

  const clampedRatio = Math.max(0, Math.min(1, liveSpeedMbps / maxScale));
  const activeEndAngle = START_ANGLE + clampedRatio * SWEEP_ANGLE;

  const cx = 180;
  const cy = 180;
  const arcRadius = 114;
  const tickOuter = 148;

  const trackPath = describeArc(cx, cy, arcRadius, START_ANGLE, START_ANGLE + SWEEP_ANGLE);
  const activePath =
    clampedRatio > 0.005
      ? describeArc(cx, cy, arcRadius, START_ANGLE, activeEndAngle)
      : "";
  const tipPos =
    clampedRatio > 0.005
      ? polarToCartesian(cx, cy, arcRadius, activeEndAngle)
      : null;

  const isUpload = phase === "upload";
  const accentPrimary = isUpload ? "#38bdf8" : "#f45b69";
  const accentSecondary = isUpload ? "#818cf8" : "#ff858d";
  const electricHighlight = isUpload ? "#bae6fd" : "#ffd1d6";

  // 8 major intervals (9 labels: 0 .. maxScale) + minor ticks
  const majorCount = 8;
  const totalTicks = majorCount * 5;

  const ticks = useMemo(() => {
    const list: Array<{
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      isMajor: boolean;
      label?: string;
      lx?: number;
      ly?: number;
      isLit: boolean;
    }> = [];

    for (let i = 0; i <= totalTicks; i += 1) {
      const ratio = i / totalTicks;
      const angle = START_ANGLE + ratio * SWEEP_ANGLE;
      const isMajor = i % 5 === 0;
      const inner = isMajor ? tickOuter - 12 : tickOuter - 6;
      const p1 = polarToCartesian(cx, cy, inner, angle);
      const p2 = polarToCartesian(cx, cy, tickOuter, angle);
      const labelPos = isMajor
        ? polarToCartesian(cx, cy, tickOuter + 18, angle)
        : null;

      list.push({
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        isMajor,
        label: isMajor ? String(Math.round(ratio * maxScale)) : undefined,
        lx: labelPos?.x,
        ly: labelPos?.y,
        isLit: ratio <= clampedRatio && clampedRatio > 0,
      });
    }
    return list;
  }, [totalTicks, maxScale, clampedRatio]);

  const statusText =
    phase === "idle"
      ? "Ready to test"
      : phase === "latency"
      ? "Measuring Ping & Jitter..."
      : phase === "download"
      ? "Testing Download Speed..."
      : phase === "upload"
      ? "Testing Upload Speed..."
      : phase === "completed"
      ? "Test Completed"
      : "Connection Error";

  return (
    <div className="relative flex flex-col items-center">
      {/* Subtle concentric radar rings behind gauge (Image 1) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-[340px] w-[340px] rounded-full border border-white/[0.03] sm:h-[410px] sm:w-[410px]" />
        <div className="absolute h-[440px] w-[440px] rounded-full border border-white/[0.02] sm:h-[520px] sm:w-[520px]" />
      </div>

      {/* Main Circular SVG Gauge */}
      <div className="relative h-[300px] w-[300px] sm:h-[360px] sm:w-[360px]">
        <svg
          viewBox="0 0 360 360"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={`Speedometer showing ${liveSpeedMbps.toFixed(1)} Mbps`}
        >
          <style>{ELECTRIC_STYLES}</style>
          <defs>
            <filter id="coralGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="electricGlow" x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="3.2" result="electricBlur" />
              <feMerge>
                <feMergeNode in="electricBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="gaugeGradient" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={accentPrimary} />
              <stop offset="100%" stopColor={accentSecondary} />
            </linearGradient>
            <linearGradient id="electricGradient" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={accentPrimary} />
              <stop offset="55%" stopColor={accentSecondary} />
              <stop offset="100%" stopColor={electricHighlight} />
            </linearGradient>
            <linearGradient id="electricCoreGradient" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={accentSecondary} />
              <stop offset="50%" stopColor={electricHighlight} />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
            <mask
              id="electricTrailMask"
              maskUnits="userSpaceOnUse"
              x="-20"
              y="-20"
              width="400"
              height="400"
            >
              <path
                d={trackPath}
                pathLength={1}
                fill="none"
                stroke="#ffffff"
                strokeWidth={28}
                strokeLinecap="butt"
                strokeDasharray="1 1"
                strokeDashoffset={roundCoord(1 - clampedRatio)}
                className="speedora-electric-mask-path"
              />
            </mask>
          </defs>

          {/* Radial ticks & numbers */}
          {ticks.map((t, idx) => (
            <g key={idx}>
              <line
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={
                  t.isLit
                    ? accentPrimary
                    : t.isMajor
                    ? "rgba(255,255,255,0.32)"
                    : "rgba(255,255,255,0.14)"
                }
                strokeWidth={t.isMajor ? 2 : 1}
                strokeLinecap="round"
                className="transition-colors duration-300"
              />
              {t.isMajor && t.label !== undefined && (
                <text
                  x={t.lx}
                  y={t.ly}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-slate-400 text-[11px] font-medium tabular-nums"
                >
                  {t.label}
                </text>
              )}
            </g>
          ))}

          {/* Base Track Arc */}
          <path
            d={trackPath}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth={6}
            strokeLinecap="round"
          />

          {/* Feathered Outer Glow Trail */}
          {activePath && (
            <motion.path
              d={activePath}
              fill="none"
              stroke={accentPrimary}
              strokeOpacity={0.28}
              strokeWidth={14}
              strokeLinecap="round"
              filter="url(#coralGlow)"
              initial={false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
            />
          )}

          {/* Crisp Primary Active Arc */}
          {activePath && (
            <motion.path
              d={activePath}
              fill="none"
              stroke="url(#gaugeGradient)"
              strokeWidth={5}
              strokeLinecap="round"
              filter="url(#coralGlow)"
              initial={false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
            />
          )}

          {/* Animated Electric Energy Trail (always mounted & masked to prevent animation restarts) */}
          <g
            mask="url(#electricTrailMask)"
            style={{
              opacity: clampedRatio > 0.005 ? 1 : 0,
              transition: "opacity 220ms ease",
            }}
          >
            {/* Soft neon outer aura */}
            <path
              d={trackPath}
              fill="none"
              stroke="url(#electricGradient)"
              strokeWidth={3.5}
              strokeOpacity={0.45}
              strokeLinecap="round"
              filter="url(#electricGlow)"
            />
            {/* Thin neon energy core filament */}
            <path
              d={trackPath}
              fill="none"
              stroke="url(#electricCoreGradient)"
              strokeWidth={1.4}
              strokeOpacity={0.85}
              strokeLinecap="round"
            />
            {/* Continuous flowing electric current */}
            <path
              d={trackPath}
              fill="none"
              stroke="url(#electricCoreGradient)"
              strokeWidth={2.1}
              strokeLinecap="round"
              strokeDasharray="28 44"
              filter="url(#electricGlow)"
              className="speedora-electric-flow"
            />
            {/* Subtle traveling energy pulses */}
            <path
              d={trackPath}
              fill="none"
              stroke="#ffffff"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeOpacity={0.88}
              strokeDasharray="2 34"
              filter="url(#electricGlow)"
              className="speedora-electric-pulse"
            />
          </g>

          {/* Synchronized Leading Energy Tip */}
          {tipPos && (
            <g className="pointer-events-none">
              <circle
                cx={tipPos.x}
                cy={tipPos.y}
                r={5.5}
                fill={accentSecondary}
                fillOpacity={0.38}
                filter="url(#electricGlow)"
              />
              <circle
                cx={tipPos.x}
                cy={tipPos.y}
                r={2.2}
                fill="#ffffff"
                fillOpacity={0.95}
              />
            </g>
          )}
        </svg>

        {/* Center Readout inside Gauge */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-3 text-center">
          <motion.div
            animate={
              isRunning ? { scale: [1, 1.08, 1], opacity: [0.8, 1, 0.8] } : { scale: 1 }
            }
            transition={{ repeat: isRunning ? Infinity : 0, duration: 1.6 }}
            className="mb-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.04]"
          >
            {isUpload ? (
              <CloudUpload className="h-4.5 w-4.5 text-[#38bdf8]" />
            ) : phase === "latency" ? (
              <Activity className="h-4.5 w-4.5 text-[#f45b69]" />
            ) : (
              <CloudDownload className="h-4.5 w-4.5 text-[#f45b69]" />
            )}
          </motion.div>

          <div className="text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl">
            {liveSpeedMbps > 0 ? liveSpeedMbps.toFixed(1) : "0.0"}
          </div>
          <div className="mt-0.5 text-xs font-medium tracking-wider text-slate-400">
            Mbps
          </div>

          <div className="mt-3 flex items-center gap-1.5 text-xs">
            <span className="font-medium text-[#f45b69]">Ping</span>
            <span className="font-semibold text-slate-200 tabular-nums">
              {pingMs !== null ? `${pingMs.toFixed(0)} ms` : "-- ms"}
            </span>
          </div>
        </div>
      </div>

      {/* Status + Provider / IP Row */}
      <div className="mt-1 flex flex-col items-center gap-2 text-center">
        <div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-3.5 py-1 text-xs font-medium text-slate-300">
          <span
            className={`h-2 w-2 rounded-full ${
              isRunning
                ? "animate-pulse bg-[#f45b69]"
                : phase === "completed"
                ? "bg-emerald-400"
                : phase === "error"
                ? "bg-amber-400"
                : "bg-slate-500"
            }`}
          />
          <span>{statusText}</span>
          {isRunning && (
            <span className="ml-1 text-slate-400 tabular-nums">
              {progress}%
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-400">
          <span>
            Provider <strong className="font-medium text-slate-200">{isp}</strong>
          </span>
          <span>
            IP Address{" "}
            <strong className="font-[family-name:var(--font-mono)] font-medium text-slate-200">
              {ip}
            </strong>
          </span>
        </div>
      </div>

      {/* Iconic Circular Start / Stop / Retest Button (Image 1) */}
      <div className="mt-6 flex items-center gap-4">
        {!isRunning ? (
          <motion.button
            type="button"
            onClick={onStart}
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.94 }}
            aria-label={phase === "completed" ? "Run speed test again" : "Start speed test"}
            className="group relative flex h-14 w-14 items-center justify-center rounded-full border border-[#f45b69]/40 bg-[#151b4d] text-[#f45b69] shadow-[0_0_28px_rgba(244,91,105,0.28)] transition-colors hover:border-[#f45b69] hover:bg-[#1a2260]"
          >
            <span className="absolute inset-0 rounded-full bg-[#f45b69]/10 opacity-0 transition-opacity group-hover:opacity-100" />
            {phase === "completed" || phase === "error" ? (
              <RotateCw className="h-5 w-5 transition-transform duration-300 group-hover:rotate-90" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            )}
          </motion.button>
        ) : (
          <motion.button
            type="button"
            onClick={onStop}
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.94 }}
            aria-label="Stop speed test"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-slate-500/40 bg-[#151b4d] text-slate-200 shadow-lg transition-colors hover:border-[#f45b69] hover:text-[#f45b69]"
          >
            <Square className="h-4.5 w-4.5 fill-current" />
          </motion.button>
        )}

        <button
          type="button"
          onClick={isRunning ? onStop : onStart}
          className="text-xs font-semibold tracking-wider text-slate-300 uppercase transition-colors hover:text-white"
        >
          {isRunning
            ? "Stop Test"
            : phase === "completed"
            ? "Retest Connection"
            : "Start Speed Test"}
        </button>
      </div>
    </div>
  );
}
