"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type SpeedTestEngine from "@cloudflare/speedtest";
import type { Results } from "@cloudflare/speedtest";
import {
  bpsToMbps,
  roundMetric,
  type SpeedSample,
  type SpeedTestMetrics,
  type TestPhase,
} from "@/lib/speedtest";

const INITIAL_METRICS: SpeedTestMetrics = {
  downloadMbps: null,
  uploadMbps: null,
  pingMs: null,
  jitterMs: null,
  packetLoss: null,
  durationMs: null,
};

export interface UseSpeedTestReturn {
  phase: TestPhase;
  isRunning: boolean;
  progress: number;
  liveSpeedMbps: number;
  metrics: SpeedTestMetrics;
  samples: SpeedSample[];
  error: string | null;
  startTest: () => Promise<void>;
  stopTest: () => void;
}

export function useSpeedTest(): UseSpeedTestReturn {
  const engineRef = useRef<SpeedTestEngine | null>(null);
  const [phase, setPhase] = useState<TestPhase>("idle");
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [liveSpeedMbps, setLiveSpeedMbps] = useState(0);
  const [metrics, setMetrics] = useState<SpeedTestMetrics>(INITIAL_METRICS);
  const [samples, setSamples] = useState<SpeedSample[]>([]);
  const [error, setError] = useState<string | null>(null);

  const syncResults = useCallback((results: Results, activePhase?: TestPhase) => {
    const pingMs = roundMetric(results.getUnloadedLatency(), 1);
    const jitterRaw = results.getUnloadedJitter();
    const jitterMs = jitterRaw !== null ? roundMetric(jitterRaw, 1) : null;
    const downloadMbps = bpsToMbps(results.getDownloadBandwidth());
    const uploadMbps = bpsToMbps(results.getUploadBandwidth());
    const packetLossRaw = results.getPacketLoss();
    const packetLoss =
      typeof packetLossRaw === "number"
        ? roundMetric(packetLossRaw * 100, 2)
        : null;
    const durationMs = roundMetric(results.getTotalDurationMs(), 0);

    setMetrics({
      downloadMbps,
      uploadMbps,
      pingMs,
      jitterMs,
      packetLoss,
      durationMs,
    });

    const dlPoints = results.getDownloadBandwidthPoints();
    const ulPoints = results.getUploadBandwidthPoints();
    const latencyPoints = results.getUnloadedLatencyPoints();

    // Update live speedometer needle/arc value with the latest instantaneous sample
    if (activePhase === "download" && dlPoints.length > 0) {
      const latest = dlPoints[dlPoints.length - 1];
      setLiveSpeedMbps(bpsToMbps(latest.bps) ?? downloadMbps ?? 0);
    } else if (activePhase === "upload" && ulPoints.length > 0) {
      const latest = ulPoints[ulPoints.length - 1];
      setLiveSpeedMbps(bpsToMbps(latest.bps) ?? uploadMbps ?? 0);
    } else if (activePhase === "completed" || results.isFinished) {
      setLiveSpeedMbps(downloadMbps ?? 0);
    }

    // Build unified time-series samples for charts
    const maxLen = Math.max(dlPoints.length, ulPoints.length, latencyPoints.length);
    const nextSamples: SpeedSample[] = [];
    for (let i = 0; i < maxLen; i += 1) {
      nextSamples.push({
        index: i + 1,
        label: `#${i + 1}`,
        downloadMbps: dlPoints[i] ? bpsToMbps(dlPoints[i].bps) : null,
        uploadMbps: ulPoints[i] ? bpsToMbps(ulPoints[i].bps) : null,
        pingMs: latencyPoints[i] !== undefined ? roundMetric(latencyPoints[i], 1) : null,
      });
    }
    setSamples(nextSamples);
  }, []);

  const stopTest = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.pause();
    }
    setIsRunning(false);
    setPhase((prev) => (prev === "completed" || prev === "error" ? prev : "idle"));
  }, []);

  const startTest = useCallback(async () => {
    if (typeof window === "undefined") return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("You appear to be offline. Please check your internet connection.");
      setPhase("error");
      setIsRunning(false);
      return;
    }

    // Pause any previous engine instance before starting fresh
    if (engineRef.current) {
      engineRef.current.pause();
      engineRef.current = null;
    }

    setError(null);
    setMetrics(INITIAL_METRICS);
    setSamples([]);
    setLiveSpeedMbps(0);
    setProgress(5);
    setPhase("latency");
    setIsRunning(true);

    try {
      const { default: SpeedTest } = await import("@cloudflare/speedtest");

      const engine = new SpeedTest({
        autoStart: false,
      });
      engineRef.current = engine;

      let currentPhase: TestPhase = "latency";
      let errorCount = 0;

      engine.onRunningChange = (running) => {
        setIsRunning(running);
      };

      engine.onPhaseChange = ({ measurementId, measurement }) => {
        if (measurement.type === "latency") {
          currentPhase = "latency";
          setPhase("latency");
          setProgress((prev) => Math.max(prev, 12));
        } else if (measurement.type === "download") {
          currentPhase = "download";
          setPhase("download");
          setProgress((prev) => Math.max(prev, Math.min(55, 22 + measurementId * 5)));
        } else if (measurement.type === "upload") {
          currentPhase = "upload";
          setPhase("upload");
          setProgress((prev) => Math.max(prev, Math.min(92, 60 + measurementId * 4)));
        }
      };

      engine.onResultsChange = () => {
        if (engineRef.current !== engine) return;
        syncResults(engine.results, currentPhase);
      };

      engine.onFinish = (finalResults) => {
        if (engineRef.current !== engine) return;
        currentPhase = "completed";
        syncResults(finalResults, "completed");
        setPhase("completed");
        setProgress(100);
        setIsRunning(false);
      };

      engine.onError = (message, status) => {
        if (engineRef.current !== engine) return;
        errorCount += 1;
        const summary = engine.results.getSummary();
        const hasAnyData =
          summary.download !== undefined ||
          summary.upload !== undefined ||
          summary.latency !== undefined;

        // If Cloudflare endpoints are completely unreachable, stop gracefully
        if (!hasAnyData && errorCount >= 2) {
          engine.pause();
          const statusNote = status ? ` (HTTP ${status})` : "";
          setError(
            `Unable to reach speed test servers${statusNote}. ${message || "Please check your network or firewall settings."}`
          );
          setPhase("error");
          setIsRunning(false);
        }
      };

      engine.play();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to initialize speed test.";
      setError(message);
      setPhase("error");
      setIsRunning(false);
    }
  }, [syncResults]);

  useEffect(() => {
    return () => {
      if (engineRef.current) {
        engineRef.current.pause();
        engineRef.current = null;
      }
    };
  }, []);

  return {
    phase,
    isRunning,
    progress,
    liveSpeedMbps,
    metrics,
    samples,
    error,
    startTest,
    stopTest,
  };
}
