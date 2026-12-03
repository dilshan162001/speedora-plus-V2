"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  NetworkInfoResponse,
  ServerLocation,
} from "@/app/api/network-info/route";
import { detectClientOS } from "@/lib/speedtest";

interface CloudflareColoObject {
  iata?: string;
  lat?: number;
  lon?: number;
  cca2?: string;
  region?: string;
  city?: string;
}

interface CloudflareLocationEntry {
  iata?: unknown;
  lat?: unknown;
  lon?: unknown;
  cca2?: unknown;
  region?: unknown;
  city?: unknown;
}

export type VisitorLocationSource = "gps" | "ip" | "unavailable";

export interface VisitorLocation {
  lat: number | null;
  lon: number | null;
  city: string | null;
  region: string | null;
  country: string | null;
  source: VisitorLocationSource;
}

export interface ClientNetworkInfo {
  ip: string;
  isp: string;
  location: string;
  colo: string;
  visitorLocation: VisitorLocation;
  serverLocation: ServerLocation | null;
  os: string;
  connectionType: string;
  loading: boolean;
  refreshEdgeLocation: () => Promise<void>;
}

function isValidCoord(val: unknown, min: number, max: number): val is number {
  return typeof val === "number" && Number.isFinite(val) && val >= min && val <= max;
}

function formatColoLabel(loc: ServerLocation | null): string | null {
  if (!loc) return null;
  const label = [loc.colo, loc.city].filter(Boolean).join(" • ");
  return label || loc.region || loc.country || null;
}

function parseColoObject(colo: CloudflareColoObject): ServerLocation | null {
  const code = typeof colo.iata === "string" && colo.iata ? colo.iata.toUpperCase() : null;
  const city = typeof colo.city === "string" && colo.city ? colo.city : null;
  const region = typeof colo.region === "string" && colo.region ? colo.region : null;
  const country = typeof colo.cca2 === "string" && colo.cca2 ? colo.cca2 : null;
  const lat = isValidCoord(colo.lat, -90, 90) ? colo.lat : null;
  const lon = isValidCoord(colo.lon, -180, 180) ? colo.lon : null;

  if (!code && !city && !region && !country && (lat === null || lon === null)) {
    return null;
  }

  return { city, region, country, lat, lon, colo: code };
}

const INITIAL_VISITOR_LOCATION: VisitorLocation = {
  lat: null,
  lon: null,
  city: null,
  region: null,
  country: null,
  source: "unavailable",
};

export function useNetworkInfo(): ClientNetworkInfo {
  const cfLocationsCacheRef = useRef<CloudflareLocationEntry[] | null>(null);
  const gpsCoordsRef = useRef<{ lat: number; lon: number } | null>(null);
  const mountedRef = useRef(true);

  const [info, setInfo] = useState<Omit<ClientNetworkInfo, "refreshEdgeLocation">>({
    ip: "Detecting...",
    isp: "Cloudflare Edge",
    location: "Auto-detecting",
    colo: "Nearest Edge",
    visitorLocation: INITIAL_VISITOR_LOCATION,
    serverLocation: null,
    os: "Detecting...",
    connectionType: "HTTPS / Direct",
    loading: true,
  });

  const lookupCloudflareColo = useCallback(
    async (coloCode: string): Promise<ServerLocation> => {
      const code = coloCode.trim().toUpperCase();
      const base: ServerLocation = {
        city: null,
        region: null,
        country: null,
        lat: null,
        lon: null,
        colo: code,
      };

      try {
        if (!cfLocationsCacheRef.current) {
          const locRes = await fetch("https://speed.cloudflare.com/locations", {
            cache: "force-cache",
          });
          if (locRes.ok) {
            const data = (await locRes.json()) as unknown;
            if (Array.isArray(data)) {
              cfLocationsCacheRef.current = data as CloudflareLocationEntry[];
            }
          }
        }

        const match = cfLocationsCacheRef.current?.find(
          (entry) =>
            typeof entry.iata === "string" && entry.iata.toUpperCase() === code
        );

        if (match) {
          return {
            city: typeof match.city === "string" && match.city ? match.city : null,
            region: typeof match.region === "string" && match.region ? match.region : null,
            country: typeof match.cca2 === "string" && match.cca2 ? match.cca2 : null,
            lat: isValidCoord(match.lat, -90, 90) ? match.lat : null,
            lon: isValidCoord(match.lon, -180, 180) ? match.lon : null,
            colo: code,
          };
        }
      } catch {
        // Keep colo code without inventing coordinates
      }

      return base;
    },
    []
  );

  const fetchNetworkAndEdgeInfo = useCallback(async () => {
    const os = detectClientOS();
    let ip = "Unavailable";
    let isp = "Cloudflare Edge";
    let location = "Global Edge";
    let colo = "Auto";
    let serverLocation: ServerLocation | null = null;

    let ipCity: string | null = null;
    let ipRegion: string | null = null;
    let ipCountry: string | null = null;
    let ipLat: number | null = null;
    let ipLon: number | null = null;

    // 1. Query our Next.js Route Handler for request-derived IP/geo headers
    try {
      const res = await fetch("/api/network-info", { cache: "no-store" });
      if (res.ok) {
        const data: NetworkInfoResponse = await res.json();
        if (data.ip && data.ip !== "Local / Unknown") {
          ip = data.ip;
        }
        ipCity = data.city;
        ipRegion = data.region;
        ipCountry = data.country;
        ipLat = data.latitude;
        ipLon = data.longitude;

        const parts = [data.city, data.region, data.country].filter(Boolean);
        if (parts.length > 0) {
          location = parts.join(", ");
        }
        if (data.serverLocation) {
          serverLocation = data.serverLocation;
          const label = formatColoLabel(data.serverLocation);
          if (label) colo = label;
        }
      }
    } catch {
      // Fallback handled below
    }

    // 2. Enrich directly from Cloudflare's public speed-test metadata endpoint
    // Note: top-level city/region/country/latitude/longitude are visitor IP-based geo;
    // `colo` identifies the Cloudflare edge data center serving the request.
    try {
      const cfRes = await fetch("https://speed.cloudflare.com/meta", {
        cache: "no-store",
      });
      if (cfRes.ok) {
        const cf = (await cfRes.json()) as {
          clientIp?: string;
          asOrganization?: string;
          city?: string;
          region?: string;
          country?: string;
          latitude?: string | number;
          longitude?: string | number;
          colo?: string | CloudflareColoObject;
        };

        if (typeof cf.clientIp === "string" && cf.clientIp) ip = cf.clientIp;
        if (typeof cf.asOrganization === "string" && cf.asOrganization) {
          isp = cf.asOrganization;
        }

        if (typeof cf.city === "string" && cf.city) ipCity = cf.city;
        if (typeof cf.region === "string" && cf.region) ipRegion = cf.region;
        if (typeof cf.country === "string" && cf.country) ipCountry = cf.country;

        const parsedCfLat =
          typeof cf.latitude === "string" ? Number(cf.latitude) : cf.latitude;
        const parsedCfLon =
          typeof cf.longitude === "string" ? Number(cf.longitude) : cf.longitude;
        if (isValidCoord(parsedCfLat, -90, 90)) ipLat = parsedCfLat;
        if (isValidCoord(parsedCfLon, -180, 180)) ipLon = parsedCfLon;

        const cfLoc = [ipCity, ipCountry].filter(Boolean).join(", ");
        if (cfLoc) location = cfLoc;

        if (typeof cf.colo === "string" && cf.colo.trim()) {
          serverLocation = await lookupCloudflareColo(cf.colo);
          const label = formatColoLabel(serverLocation);
          if (label) colo = label;
        } else if (typeof cf.colo === "object" && cf.colo !== null) {
          const parsed = parseColoObject(cf.colo);
          if (parsed) {
            serverLocation = parsed;
            const label = formatColoLabel(parsed);
            if (label) colo = label;
          }
        }
      }
    } catch {
      // Keep server-derived info if Cloudflare meta is blocked
    }

    // Detect browser Network Information API if available
    let connectionType = "HTTPS / Direct";
    if (typeof navigator !== "undefined") {
      const nav = navigator as Navigator & {
        connection?: { effectiveType?: string; type?: string };
      };
      if (nav.connection?.effectiveType) {
        connectionType = nav.connection.effectiveType.toUpperCase();
        if (nav.connection.type && nav.connection.type !== "unknown") {
          connectionType = `${nav.connection.type} (${connectionType})`;
        }
      }
    }

    const gps = gpsCoordsRef.current;
    const visitorLocation: VisitorLocation = gps
      ? {
          lat: gps.lat,
          lon: gps.lon,
          city: ipCity,
          region: ipRegion,
          country: ipCountry,
          source: "gps",
        }
      : ipLat !== null && ipLon !== null
      ? {
          lat: ipLat,
          lon: ipLon,
          city: ipCity,
          region: ipRegion,
          country: ipCountry,
          source: "ip",
        }
      : {
          lat: null,
          lon: null,
          city: ipCity,
          region: ipRegion,
          country: ipCountry,
          source: "unavailable",
        };

    if (mountedRef.current) {
      setInfo({
        ip,
        isp,
        location,
        colo,
        visitorLocation,
        serverLocation,
        os,
        connectionType,
        loading: false,
      });
    }
  }, [lookupCloudflareColo]);

  useEffect(() => {
    mountedRef.current = true;
    fetchNetworkAndEdgeInfo();

    // Request browser Geolocation API for visitor's actual coordinates
    if (typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          if (
            mountedRef.current &&
            isValidCoord(latitude, -90, 90) &&
            isValidCoord(longitude, -180, 180)
          ) {
            gpsCoordsRef.current = { lat: latitude, lon: longitude };
            setInfo((prev) => ({
              ...prev,
              visitorLocation: {
                ...prev.visitorLocation,
                lat: latitude,
                lon: longitude,
                source: "gps",
              },
            }));
          }
        },
        () => {
          // Permission denied or unavailable — keep IP-based fallback
        },
        {
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 300000,
        }
      );
    }

    return () => {
      mountedRef.current = false;
    };
  }, [fetchNetworkAndEdgeInfo]);

  return {
    ...info,
    refreshEdgeLocation: fetchNetworkAndEdgeInfo,
  };
}
