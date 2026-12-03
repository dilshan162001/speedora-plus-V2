"use client";

import { motion } from "framer-motion";
import { CloudDownload, CloudUpload, Activity, Waves } from "lucide-react";

const METRIC_CARDS = [
  {
    title: "Download Speed",
    unit: "Mbps",
    icon: CloudDownload,
    accent: "text-[#f45b69]",
    glow: "bg-[#f45b69]/10 border-[#f45b69]/25",
    description:
      "Measures how quickly data travels from the internet to your device. Higher download speeds mean smoother 4K streaming, faster file downloads, and responsive web browsing across multiple devices.",
  },
  {
    title: "Upload Speed",
    unit: "Mbps",
    icon: CloudUpload,
    accent: "text-[#38bdf8]",
    glow: "bg-[#38bdf8]/10 border-[#38bdf8]/25",
    description:
      "Measures how fast your connection sends data to the internet. Strong upload speeds are essential for crisp video calls, cloud backups, live streaming, and sending large files.",
  },
  {
    title: "Ping / Latency",
    unit: "ms",
    icon: Activity,
    accent: "text-emerald-400",
    glow: "bg-emerald-400/10 border-emerald-400/25",
    description:
      "The round-trip time it takes a small packet to reach the test server and return. Lower ping (under 20–30 ms) is critical for competitive online gaming and real-time voice/video calls.",
  },
  {
    title: "Jitter",
    unit: "ms",
    icon: Waves,
    accent: "text-indigo-400",
    glow: "bg-indigo-400/10 border-indigo-400/25",
    description:
      "Measures the variation in ping over time. Low jitter indicates a stable, consistent connection without sudden lag spikes, dropped frames, or choppy audio during calls.",
  },
];

export function MetricsGuide() {
  return (
    <section
      id="metrics-info"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mb-8 max-w-2xl">
        <h2 className="text-xl font-bold text-white sm:text-2xl">
          Understanding Your Speed Test Metrics
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Every metric measured by Speedora Plus reflects a distinct aspect of
          your real-world internet quality.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {METRIC_CARDS.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.article
              key={card.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
              className="speedora-card flex flex-col justify-between rounded-2xl p-6 transition-colors hover:border-white/15"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${card.glow}`}
                  >
                    <Icon className={`h-5 w-5 ${card.accent}`} />
                  </div>
                  <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[11px] font-medium text-slate-400">
                    {card.unit}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-semibold text-white">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {card.description}
                </p>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
