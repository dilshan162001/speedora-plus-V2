export type TestPhase =
  | "idle"
  | "latency"
  | "download"
  | "upload"
  | "completed"
  | "error";

export interface SpeedSample {
  index: number;
  label: string;
  downloadMbps: number | null;
  uploadMbps: number | null;
  pingMs: number | null;
}

export interface SpeedTestMetrics {
  downloadMbps: number | null;
  uploadMbps: number | null;
  pingMs: number | null;
  jitterMs: number | null;
  packetLoss: number | null;
  durationMs: number | null;
}

export interface SuitabilityCategory {
  id: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  score: number | null; // 0-100 when test completed, null when idle
  rating: "Excellent" | "Good" | "Fair" | "Poor" | null;
}

export function bpsToMbps(bps: number | undefined | null): number | null {
  if (typeof bps !== "number" || !Number.isFinite(bps) || bps < 0) {
    return null;
  }
  return Math.round((bps / 1_000_000) * 10) / 10;
}

export function roundMetric(val: number | undefined | null, decimals = 1): number | null {
  if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
    return null;
  }
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

export function getRatingFromScore(
  score: number
): "Excellent" | "Good" | "Fair" | "Poor" {
  if (score >= 85) return "Excellent";
  if (score >= 65) return "Good";
  if (score >= 40) return "Fair";
  return "Poor";
}

function clampScore(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

/**
 * Computes real suitability scores (0-100) for the 5 connection use cases
 * based on measured download, upload, ping, and jitter.
 */
export function computeSuitability(
  metrics: SpeedTestMetrics,
  isCompleted: boolean
): SuitabilityCategory[] {
  const dl = metrics.downloadMbps;
  const ul = metrics.uploadMbps;
  const ping = metrics.pingMs;
  const jitter = metrics.jitterMs;

  const hasMetrics =
    isCompleted && dl !== null && ul !== null && ping !== null;

  const calcBrowsing = () => {
    if (!hasMetrics) return null;
    const dlScore = Math.min(1, dl / 15) * 65;
    const pingScore = Math.max(0, 1 - Math.max(0, ping - 20) / 150) * 35;
    return clampScore(dlScore + pingScore);
  };

  const calcHd1080 = () => {
    if (!hasMetrics) return null;
    const dlScore = Math.min(1, dl / 25) * 75;
    const pingScore = Math.max(0, 1 - Math.max(0, ping - 30) / 150) * 15;
    const jitterScore =
      jitter !== null ? Math.max(0, 1 - Math.max(0, jitter - 10) / 40) * 10 : 10;
    return clampScore(dlScore + pingScore + jitterScore);
  };

  const calcGaming = () => {
    if (!hasMetrics) return null;
    const pingScore = Math.max(0, 1 - Math.max(0, ping - 15) / 85) * 55;
    const jitterScore =
      jitter !== null ? Math.max(0, 1 - Math.max(0, jitter - 3) / 25) * 25 : 20;
    const bwScore = Math.min(1, Math.min(dl / 25, ul / 5)) * 20;
    return clampScore(pingScore + jitterScore + bwScore);
  };

  const calc4k = () => {
    if (!hasMetrics) return null;
    const dlScore = Math.min(1, dl / 50) * 80;
    const jitterScore =
      jitter !== null ? Math.max(0, 1 - Math.max(0, jitter - 8) / 35) * 10 : 10;
    const pingScore = Math.max(0, 1 - Math.max(0, ping - 30) / 120) * 10;
    return clampScore(dlScore + jitterScore + pingScore);
  };

  const calcCloudLive = () => {
    if (!hasMetrics) return null;
    const dlScore = Math.min(1, dl / 50) * 35;
    const ulScore = Math.min(1, ul / 20) * 30;
    const pingScore = Math.max(0, 1 - Math.max(0, ping - 20) / 80) * 25;
    const jitterScore =
      jitter !== null ? Math.max(0, 1 - Math.max(0, jitter - 5) / 25) * 10 : 10;
    return clampScore(dlScore + ulScore + pingScore + jitterScore);
  };

  const rawItems: Array<Omit<SuitabilityCategory, "rating">> = [
    {
      id: "browsing",
      shortLabel: "Browsing",
      title: "Basic Browsing & Social Media",
      subtitle: "Websites, feeds, messaging, light media",
      score: calcBrowsing(),
    },
    {
      id: "hd1080",
      shortLabel: "HD 1080p",
      title: "HD Video Streaming (1080p)",
      subtitle: "Netflix, YouTube, Disney+ in Full HD",
      score: calcHd1080(),
    },
    {
      id: "gaming",
      shortLabel: "Gaming",
      title: "Competitive Online Gaming",
      subtitle: "FPS / esports — latency matters most",
      score: calcGaming(),
    },
    {
      id: "uhd4k",
      shortLabel: "4K UHD",
      title: "4K Ultra HD Streaming",
      subtitle: "4K HDR video without buffering",
      score: calc4k(),
    },
    {
      id: "cloud",
      shortLabel: "Cloud / Live",
      title: "Cloud Gaming & Live Streaming",
      subtitle: "GeForce Now / xCloud + Twitch / YouTube Live",
      score: calcCloudLive(),
    },
  ];

  return rawItems.map((item) => ({
    ...item,
    rating: item.score !== null ? getRatingFromScore(item.score) : null,
  }));
}

export function detectClientOS(): string {
  if (typeof navigator === "undefined") return "Unknown OS";
  const ua = navigator.userAgent;
  if (/Windows NT 10\.0/.test(ua)) return "Windows 10/11";
  if (/Windows/.test(ua)) return "Windows";
  if (/Mac OS X/.test(ua)) return "macOS";
  if (/Android/.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Linux/.test(ua)) return "Linux";
  return "Unknown OS";
}
