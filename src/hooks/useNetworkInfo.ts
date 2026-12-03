"use client";

import { useEffect, useState } from "react";
import type { NetworkInfoResponse } from "@/app/api/network-info/route";
import { detectClientOS } from "@/lib/speedtest";

interface CloudflareColo {
  iata?: string;
  lat?: number;
  lon?: number;
  cca2?: string;
  region?: string;
  city?: string;
}

function formatColo(colo: string | CloudflareColo | null | undefined): string | null {
  if (!colo) return null;
  if (typeof colo === "string") return colo;
  if (typeof colo === "object") {
    const label = [colo.iata, colo.city].filter(Boolean).join(" • ");
    return label || colo.region || colo.cca2 || null;
  }
  return null;
}

export interface ClientNetworkInfo {
  ip: string;
  isp: string;
  location: string;
  colo: string;
  os: string;
  connectionType: string;
  loading: boolean;
}

export function useNetworkInfo(): ClientNetworkInfo {
  const [info, setInfo] = useState<ClientNetworkInfo>({
    ip: "Detecting...",
    isp: "Cloudflare Edge",
    location: "Auto-detecting",
    colo: "Nearest Edge",
    os: "Detecting...",
    connectionType: "HTTPS / Direct",
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadNetworkInfo() {
      const os = detectClientOS();
      let ip = "Unavailable";
      let isp = "Cloudflare Edge";
      let location = "Global Edge";
      let colo = "Auto";

      // 1. Query our Next.js Route Handler for request-derived IP/geo headers
      try {
        const res = await fetch("/api/network-info", { cache: "no-store" });
        if (res.ok) {
          const data: NetworkInfoResponse = await res.json();
          if (data.ip && data.ip !== "Local / Unknown") {
            ip = data.ip;
          }
          const parts = [data.city, data.region, data.country].filter(Boolean);
          if (parts.length > 0) {
            location = parts.join(", ");
          }
        }
      } catch {
        // Fallback handled below
      }

      // 2. Enrich directly from Cloudflare's public speed-test metadata endpoint
      try {
        const cfRes = await fetch("https://speed.cloudflare.com/meta", {
          cache: "no-store",
        });
        if (cfRes.ok) {
          const cf = (await cfRes.json()) as {
            clientIp?: string;
            asOrganization?: string;
            city?: string;
            country?: string;
            colo?: string | CloudflareColo;
          };
          if (typeof cf.clientIp === "string" && cf.clientIp) ip = cf.clientIp;
          if (typeof cf.asOrganization === "string" && cf.asOrganization) {
            isp = cf.asOrganization;
          }
          const cfLoc = [cf.city, cf.country]
            .filter((v): v is string => typeof v === "string" && v.length > 0)
            .join(", ");
          if (cfLoc) location = cfLoc;
          const formattedColo = formatColo(cf.colo);
          if (formattedColo) colo = formattedColo;
        }
      } catch {
        // Keep server-derived info if Cloudflare meta is blocked
      }

      // Detect browser Network Information API if available
      let connectionType = "HTTPS / Direct";
      const nav = navigator as Navigator & {
        connection?: { effectiveType?: string; type?: string };
      };
      if (nav.connection?.effectiveType) {
        connectionType = nav.connection.effectiveType.toUpperCase();
        if (nav.connection.type && nav.connection.type !== "unknown") {
          connectionType = `${nav.connection.type} (${connectionType})`;
        }
      }

      if (!cancelled) {
        setInfo({
          ip,
          isp,
          location,
          colo,
          os,
          connectionType,
          loading: false,
        });
      }
    }

    loadNetworkInfo();

    return () => {
      cancelled = true;
    };
  }, []);

  return info;
}
