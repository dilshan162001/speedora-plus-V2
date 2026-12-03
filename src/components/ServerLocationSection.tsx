"use client";

import dynamic from "next/dynamic";
import {
  MapPin,
  Globe,
  Radio,
  Server,
  Navigation,
  Ruler,
  AlertCircle,
} from "lucide-react";
import type { ClientNetworkInfo } from "@/hooks/useNetworkInfo";

const ServerLocationMapCanvas = dynamic(
  () =>
    import("./ServerLocationMapCanvas").then(
      (mod) => mod.ServerLocationMapCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center bg-[#070b24] sm:h-[380px] lg:h-[420px]">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f45b69]/30 border-t-[#f45b69]" />
          <span className="text-xs font-medium text-slate-400">
            Loading interactive connection map...
          </span>
        </div>
      </div>
    ),
  }
);

interface ServerLocationSectionProps {
  networkInfo: ClientNetworkInfo;
}

function isValidCoord(val: unknown, min: number, max: number): val is number {
  return typeof val === "number" && Number.isFinite(val) && val >= min && val <= max;
}

function calculateStraightLineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function ServerLocationSection({
  networkInfo,
}: ServerLocationSectionProps) {
  const { visitorLocation, serverLocation, loading } = networkInfo;

  const hasVisitorCoords =
    isValidCoord(visitorLocation.lat, -90, 90) &&
    isValidCoord(visitorLocation.lon, -180, 180);

  const hasServerCoords =
    isValidCoord(serverLocation?.lat, -90, 90) &&
    isValidCoord(serverLocation?.lon, -180, 180);

  const canRenderMap = hasVisitorCoords || hasServerCoords;

  const distanceKm =
    hasVisitorCoords &&
    hasServerCoords &&
    visitorLocation.lat !== null &&
    visitorLocation.lon !== null &&
    serverLocation?.lat != null &&
    serverLocation?.lon != null
      ? calculateStraightLineKm(
          visitorLocation.lat,
          visitorLocation.lon,
          serverLocation.lat,
          serverLocation.lon
        )
      : null;

  const visitorDisplay = [
    visitorLocation.city,
    visitorLocation.region,
    visitorLocation.country,
  ]
    .filter(Boolean)
    .join(", ");

  const serverDisplay = [serverLocation?.city, serverLocation?.region]
    .filter(Boolean)
    .join(", ");

  return (
    <section
      id="server-location"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-xl font-bold text-white sm:text-2xl">
            Our Test Server Location
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            See the Cloudflare edge location used for your internet speed test.
          </p>
        </div>

        {/* Map Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8] shadow-[0_0_8px_#38bdf8]" />
            Your Location
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f45b69] shadow-[0_0_8px_#f45b69]" />
            Connected Server
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Dark Map Container */}
        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070b24] shadow-[0_20px_50px_rgba(3,6,24,0.55)] lg:col-span-8">
          {loading && !canRenderMap ? (
            <div className="flex h-[320px] w-full items-center justify-center sm:h-[380px] lg:h-[420px]">
              <div className="flex flex-col items-center gap-2.5 text-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#f45b69]/30 border-t-[#f45b69]" />
                <span className="text-xs font-medium text-slate-400">
                  Detecting visitor and Cloudflare edge locations...
                </span>
              </div>
            </div>
          ) : canRenderMap ? (
            <ServerLocationMapCanvas
              visitorLocation={visitorLocation}
              serverLocation={serverLocation}
            />
          ) : (
            <div className="flex h-[320px] w-full flex-col items-center justify-center gap-3 px-6 text-center sm:h-[380px] lg:h-[420px]">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03]">
                <AlertCircle className="h-5 w-5 text-slate-400" />
              </div>
              <div className="max-w-sm">
                <p className="text-sm font-semibold text-white">
                  Location Coordinates Unavailable
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Unable to resolve coordinates for your location or the
                  Cloudflare edge data center. Your speed test still runs
                  normally against the nearest Cloudflare edge node.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Information Panel */}
        <aside className="speedora-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f45b69]/25 bg-[#f45b69]/10">
                  <Server className="h-5 w-5 text-[#f45b69]" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Connection Overview
                  </h3>
                  <p className="text-xs text-slate-400">
                    Visitor to Cloudflare Edge
                  </p>
                </div>
              </div>

              {serverLocation?.colo && (
                <span className="rounded-full border border-[#f45b69]/30 bg-[#f45b69]/10 px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs font-semibold tracking-wider text-[#ff858d]">
                  {serverLocation.colo}
                </span>
              )}
            </div>

            <dl className="mt-5 space-y-4">
              {/* Your Location */}
              <div className="flex items-start gap-3">
                <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-[#38bdf8]" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <dt className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                      Your Location
                    </dt>
                    {visitorLocation.source !== "unavailable" && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          visitorLocation.source === "gps"
                            ? "border border-[#38bdf8]/30 bg-[#38bdf8]/10 text-[#7dd3fc]"
                            : "border border-white/10 bg-white/[0.04] text-slate-300"
                        }`}
                      >
                        {visitorLocation.source === "gps"
                          ? "Browser GPS"
                          : "IP Approximate"}
                      </span>
                    )}
                  </div>
                  <dd className="mt-0.5 truncate text-sm font-semibold text-white">
                    {loading && visitorLocation.source === "unavailable"
                      ? "Detecting..."
                      : visitorDisplay ||
                        (hasVisitorCoords &&
                        visitorLocation.lat !== null &&
                        visitorLocation.lon !== null
                          ? `${visitorLocation.lat.toFixed(4)}°, ${visitorLocation.lon.toFixed(4)}°`
                          : "Unavailable")}
                  </dd>
                  {visitorDisplay &&
                    hasVisitorCoords &&
                    visitorLocation.lat !== null &&
                    visitorLocation.lon !== null && (
                      <p className="mt-0.5 font-[family-name:var(--font-mono)] text-[11px] text-slate-400 tabular-nums">
                        {visitorLocation.lat.toFixed(4)}°,{" "}
                        {visitorLocation.lon.toFixed(4)}°
                      </p>
                    )}
                </div>
              </div>

              {/* Connected Cloudflare Data Center */}
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#f45b69]" />
                <div className="min-w-0 flex-1">
                  <dt className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                    Connected Cloudflare Data Center
                  </dt>
                  <dd className="mt-0.5 truncate text-sm font-semibold text-white">
                    {loading && !serverLocation
                      ? "Detecting..."
                      : serverDisplay ||
                        (serverLocation?.colo
                          ? `Cloudflare Edge (${serverLocation.colo})`
                          : "Unavailable")}
                  </dd>
                </div>
              </div>

              {/* Data Center Code */}
              <div className="flex items-start gap-3">
                <Radio className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <dt className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                    Data Center Code
                  </dt>
                  <dd className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold text-white">
                    {loading && !serverLocation?.colo
                      ? "Detecting..."
                      : serverLocation?.colo || "Unavailable"}
                  </dd>
                </div>
              </div>

              {/* Country */}
              <div className="flex items-start gap-3">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <dt className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                    Country
                  </dt>
                  <dd className="mt-0.5 truncate text-sm font-semibold text-white">
                    {loading && !serverLocation?.country
                      ? "Detecting..."
                      : serverLocation?.country || "Unavailable"}
                  </dd>
                </div>
              </div>

              {/* Straight-line Distance */}
              <div className="flex items-start gap-3">
                <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                <div className="min-w-0 flex-1">
                  <dt className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                    Distance
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-white tabular-nums">
                    {distanceKm !== null
                      ? `~${Math.round(distanceKm).toLocaleString()} km (${Math.round(distanceKm * 0.621371).toLocaleString()} mi)`
                      : "Unavailable"}
                  </dd>
                  {distanceKm !== null && (
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Approx. straight-line distance
                    </p>
                  )}
                </div>
              </div>
            </dl>
          </div>

          <div className="mt-6 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-400">
            The animated arc shows a visual connection between your location and
            the Cloudflare edge node, not the exact physical network route.
          </div>
        </aside>
      </div>
    </section>
  );
}
