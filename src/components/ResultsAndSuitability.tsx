"use client";

import { motion } from "framer-motion";
import {
  Globe,
  Tv,
  Gamepad2,
  MonitorPlay,
  Cloud,
  RotateCw,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import {
  computeSuitability,
  type SpeedSample,
  type SpeedTestMetrics,
  type TestPhase,
} from "@/lib/speedtest";

interface ResultsAndSuitabilityProps {
  phase: TestPhase;
  isRunning: boolean;
  metrics: SpeedTestMetrics;
  samples: SpeedSample[];
  onRetest: () => void;
}

const SUITABILITY_ICONS: Record<string, typeof Globe> = {
  browsing: Globe,
  hd1080: Tv,
  gaming: Gamepad2,
  uhd4k: MonitorPlay,
  cloud: Cloud,
};

function getBarColor(score: number | null): string {
  if (score === null) return "rgba(255,255,255,0.08)";
  if (score >= 85) return "#34d399";
  if (score >= 65) return "#38bdf8";
  if (score >= 40) return "#fbbf24";
  return "#f45b69";
}

export function ResultsAndSuitability({
  phase,
  isRunning,
  metrics,
  samples,
  onRetest,
}: ResultsAndSuitabilityProps) {
  const isCompleted = phase === "completed";
  const suitability = computeSuitability(metrics, isCompleted);

  const chartData = suitability.map((item) => ({
    name: item.shortLabel,
    score: item.score ?? 0,
    rawScore: item.score,
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
      {/* Results & Live Throughput Chart Section */}
      <motion.section
        id="results"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.45 }}
        className="speedora-card rounded-3xl p-6 sm:p-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-5 w-5 ${
                  isCompleted ? "text-emerald-400" : "text-slate-400"
                }`}
              />
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                {isCompleted ? "Test Results Summary" : "Real-Time Performance"}
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {isCompleted
                ? "Completed measurements from Cloudflare's edge network."
                : "Run a speed test above to view your throughput timeline and final summary."}
            </p>
          </div>

          <motion.button
            type="button"
            onClick={onRetest}
            disabled={isRunning}
            whileHover={{ scale: isRunning ? 1 : 1.03 }}
            whileTap={{ scale: isRunning ? 1 : 0.97 }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#f45b69]/40 bg-[#f45b69]/15 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#f45b69]/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCw className={`h-4 w-4 ${isRunning ? "animate-spin" : ""}`} />
            <span>
              {isRunning
                ? "Testing..."
                : isCompleted
                ? "Run Test Again"
                : "Start Speed Test"}
            </span>
          </motion.button>
        </div>

        {/* 4 Summary Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/[0.05] bg-white/[0.02] p-4">
            <span className="text-xs font-medium text-slate-400">Download</span>
            <div className="mt-1 text-2xl font-bold text-white tabular-nums">
              {metrics.downloadMbps !== null
                ? `${metrics.downloadMbps.toFixed(1)}`
                : "--"}
              <span className="ml-1 text-xs font-normal text-slate-400">
                Mbps
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.05] bg-white/[0.02] p-4">
            <span className="text-xs font-medium text-slate-400">Upload</span>
            <div className="mt-1 text-2xl font-bold text-white tabular-nums">
              {metrics.uploadMbps !== null
                ? `${metrics.uploadMbps.toFixed(1)}`
                : "--"}
              <span className="ml-1 text-xs font-normal text-slate-400">
                Mbps
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.05] bg-white/[0.02] p-4">
            <span className="text-xs font-medium text-slate-400">
              Ping / Latency
            </span>
            <div className="mt-1 text-2xl font-bold text-white tabular-nums">
              {metrics.pingMs !== null ? `${metrics.pingMs.toFixed(1)}` : "--"}
              <span className="ml-1 text-xs font-normal text-slate-400">
                ms
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.05] bg-white/[0.02] p-4">
            <span className="text-xs font-medium text-slate-400">Jitter</span>
            <div className="mt-1 text-2xl font-bold text-white tabular-nums">
              {metrics.jitterMs !== null
                ? `${metrics.jitterMs.toFixed(1)}`
                : "--"}
              <span className="ml-1 text-xs font-normal text-slate-400">
                ms
              </span>
            </div>
          </div>
        </div>

        {/* Recharts Throughput Timeline */}
        <div className="mt-6 h-56 w-full rounded-2xl border border-white/[0.05] bg-[#070b22]/70 p-4">
          {samples.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={samples}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="dlGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f45b69" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f45b69" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ulGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit=" Mbps"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0c1133",
                    borderColor: "rgba(255,255,255,0.1)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="downloadMbps"
                  name="Download (Mbps)"
                  stroke="#f45b69"
                  strokeWidth={2}
                  fill="url(#dlGrad)"
                  connectNulls
                />
                <Area
                  type="monotone"
                  dataKey="uploadMbps"
                  name="Upload (Mbps)"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  fill="url(#ulGrad)"
                  connectNulls
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              Throughput samples will appear here during your speed test.
            </div>
          )}
        </div>
      </motion.section>

      {/* "What this connection is good for" Section (Image 2 Reference) */}
      <motion.section
        id="suitability"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.45 }}
        className="rounded-3xl border border-white/[0.07] bg-[#070a14]/90 p-6 sm:p-8"
      >
        <div className="mb-6">
          <h2 className="text-xl font-bold text-white sm:text-2xl">
            What this connection is good for
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Recommendations based on download, upload, ping, and jitter
          </p>
        </div>

        {/* Horizontal Bar Chart matching Image 2 */}
        <div className="mb-8 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
            >
              <XAxis
                type="number"
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fill: "#64748b", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={90}
                tick={{ fill: "#cbd5e1", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                contentStyle={{
                  backgroundColor: "#0c1133",
                  borderColor: "rgba(255,255,255,0.1)",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
                formatter={(val) => [`${val ?? 0}%`, "Suitability"]}
              />
              <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={14}>
                {chartData.map((entry, idx) => (
                  <Cell key={idx} fill={getBarColor(entry.rawScore)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* 5 Activity Rows matching Image 2 */}
        <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-[#0a0d18]">
          {suitability.map((item) => {
            const Icon = SUITABILITY_ICONS[item.id] ?? Globe;
            const score = item.score;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-slate-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">
                        {item.title}
                      </span>
                      <span className="text-xs text-slate-400">
                        •{" "}
                        {item.rating ? (
                          <span
                            className={
                              item.rating === "Excellent"
                                ? "text-emerald-400"
                                : item.rating === "Good"
                                ? "text-sky-400"
                                : item.rating === "Fair"
                                ? "text-amber-400"
                                : "text-[#f45b69]"
                            }
                          >
                            {item.rating}
                          </span>
                        ) : (
                          "Run a test"
                        )}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:w-44 sm:justify-end">
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/[0.08]">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: getBarColor(score) }}
                      initial={{ width: 0 }}
                      animate={{ width: `${score ?? 0}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs font-medium text-slate-400 tabular-nums">
                    {score !== null ? `${score}%` : "—"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {!isCompleted && (
          <p className="mt-4 text-xs text-slate-500">
            • Complete a speed test to see personalized recommendations
          </p>
        )}
      </motion.section>
    </div>
  );
}
