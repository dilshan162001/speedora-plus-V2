"use client";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { ServerLocation } from "@/app/api/network-info/route";
import type { VisitorLocation } from "@/hooks/useNetworkInfo";

interface ServerLocationMapCanvasProps {
  visitorLocation: VisitorLocation;
  serverLocation: ServerLocation | null;
}

const MAP_STYLES = `
  .speedora-leaflet-map .leaflet-container {
    background: #070b24;
    font-family: var(--font-sans), system-ui, sans-serif;
  }
  .speedora-leaflet-map .leaflet-tile-pane {
    filter: invert(100%) hue-rotate(180deg) brightness(92%) contrast(92%) saturate(80%);
  }
  .speedora-leaflet-map .leaflet-control-zoom a {
    background: rgba(15, 21, 58, 0.92);
    color: #e2e8f0;
    border-color: rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(8px);
    transition: background-color 150ms ease, color 150ms ease;
  }
  .speedora-leaflet-map .leaflet-control-zoom a:hover {
    background: rgba(244, 91, 105, 0.22);
    color: #ffffff;
  }
  .speedora-leaflet-map .leaflet-control-attribution {
    background: rgba(6, 9, 36, 0.78);
    color: #94a3b8;
    font-size: 10px;
    backdrop-filter: blur(6px);
    border-top-left-radius: 6px;
  }
  .speedora-leaflet-map .leaflet-control-attribution a {
    color: #cbd5e1;
  }
  .speedora-leaflet-map .leaflet-popup-content-wrapper,
  .speedora-leaflet-map .leaflet-popup-tip {
    background: rgba(13, 18, 52, 0.96);
    color: #f8fafc;
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.48);
    backdrop-filter: blur(12px);
  }
  .speedora-leaflet-map .leaflet-popup-close-button {
    color: #94a3b8;
  }
  .speedora-leaflet-map .leaflet-popup-close-button:hover {
    color: #ffffff;
  }
  @keyframes speedoraMarkerPulse {
    0% {
      transform: scale(0.85);
      opacity: 0.75;
    }
    70% {
      transform: scale(2.25);
      opacity: 0;
    }
    100% {
      transform: scale(2.25);
      opacity: 0;
    }
  }
  @keyframes speedoraConnectionPulse {
    from {
      stroke-dashoffset: 0;
    }
    to {
      stroke-dashoffset: -24;
    }
  }
  .speedora-connection-pulse {
    animation: speedoraConnectionPulse 1.35s linear infinite;
    filter: drop-shadow(0 0 5px rgba(56, 189, 248, 0.75));
  }
  .speedora-marker-wrapper {
    position: relative;
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .speedora-marker-pulse-visitor {
    position: absolute;
    width: 22px;
    height: 22px;
    border-radius: 9999px;
    background: rgba(56, 189, 248, 0.4);
    border: 1.5px solid rgba(56, 189, 248, 0.85);
    animation: speedoraMarkerPulse 2.3s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }
  .speedora-marker-halo-visitor {
    position: absolute;
    width: 18px;
    height: 18px;
    border-radius: 9999px;
    background: rgba(56, 189, 248, 0.25);
    box-shadow: 0 0 16px rgba(56, 189, 248, 0.85);
  }
  .speedora-marker-core-visitor {
    position: relative;
    width: 10px;
    height: 10px;
    border-radius: 9999px;
    background: #38bdf8;
    border: 2px solid #ffffff;
    box-shadow: 0 0 10px rgba(56, 189, 248, 0.95);
  }
  .speedora-marker-pulse-server {
    position: absolute;
    width: 24px;
    height: 24px;
    border-radius: 9999px;
    background: rgba(244, 91, 105, 0.45);
    border: 1.5px solid rgba(244, 91, 105, 0.85);
    animation: speedoraMarkerPulse 2.1s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }
  .speedora-marker-halo-server {
    position: absolute;
    width: 20px;
    height: 20px;
    border-radius: 9999px;
    background: rgba(244, 91, 105, 0.28);
    box-shadow: 0 0 18px rgba(244, 91, 105, 0.85);
  }
  .speedora-marker-core-server {
    position: relative;
    width: 11px;
    height: 11px;
    border-radius: 9999px;
    background: #f45b69;
    border: 2px solid #ffffff;
    box-shadow: 0 0 10px rgba(244, 91, 105, 0.95);
  }
  @media (prefers-reduced-motion: reduce) {
    .speedora-marker-pulse-visitor,
    .speedora-marker-pulse-server {
      animation: none;
      opacity: 0.35;
      transform: scale(1.2);
    }
    .speedora-connection-pulse {
      animation: none;
    }
  }
`;

function isValidLatLon(lat: number | null | undefined, lon: number | null | undefined): boolean {
  return (
    typeof lat === "number" &&
    typeof lon === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

function buildCurvedPath(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  segments = 40
): [number, number][] {
  const dLat = lat2 - lat1;
  const dLon = lon2 - lon1;
  const dist = Math.hypot(dLat, dLon);

  if (dist < 0.0001) {
    return [
      [lat1, lon1],
      [lat2, lon2],
    ];
  }

  // Subtle perpendicular curve control point (bends northward/upward gently)
  const midLat = (lat1 + lat2) / 2;
  const midLon = (lon1 + lon2) / 2;
  const offsetScale = 0.18;
  const ctrlLat = midLat + Math.abs(dLon) * offsetScale + (dLon === 0 ? dist * 0.12 : 0);
  const ctrlLon = midLon - dLat * offsetScale * 0.35;

  const points: [number, number][] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const inv = 1 - t;
    const lat = inv * inv * lat1 + 2 * inv * t * ctrlLat + t * t * lat2;
    const lon = inv * inv * lon1 + 2 * inv * t * ctrlLon + t * t * lon2;
    points.push([lat, lon]);
  }
  return points;
}

function MapViewportController({
  visitorLat,
  visitorLon,
  serverLat,
  serverLon,
}: {
  visitorLat: number | null;
  visitorLon: number | null;
  serverLat: number | null;
  serverLon: number | null;
}) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const hasVisitor = isValidLatLon(visitorLat, visitorLon);
    const hasServer = isValidLatLon(serverLat, serverLon);

    if (hasVisitor && hasServer && visitorLat !== null && visitorLon !== null && serverLat !== null && serverLon !== null) {
      const bounds = L.latLngBounds([
        [visitorLat, visitorLon],
        [serverLat, serverLon],
      ]);
      map.fitBounds(bounds, {
        padding: [56, 56],
        maxZoom: 11,
        animate: !prefersReducedMotion,
      });
    } else if (hasServer && serverLat !== null && serverLon !== null) {
      if (prefersReducedMotion) {
        map.setView([serverLat, serverLon], 9, { animate: false });
      } else {
        map.flyTo([serverLat, serverLon], 9, { duration: 1 });
      }
    } else if (hasVisitor && visitorLat !== null && visitorLon !== null) {
      if (prefersReducedMotion) {
        map.setView([visitorLat, visitorLon], 9, { animate: false });
      } else {
        map.flyTo([visitorLat, visitorLon], 9, { duration: 1 });
      }
    }
  }, [map, visitorLat, visitorLon, serverLat, serverLon]);

  return null;
}

export function ServerLocationMapCanvas({
  visitorLocation,
  serverLocation,
}: ServerLocationMapCanvasProps) {
  const hasVisitor = isValidLatLon(visitorLocation.lat, visitorLocation.lon);
  const hasServer = isValidLatLon(serverLocation?.lat, serverLocation?.lon);

  const visitorIcon = useMemo(
    () =>
      L.divIcon({
        className: "speedora-custom-marker",
        html: `
          <div class="speedora-marker-wrapper" aria-hidden="true">
            <span class="speedora-marker-pulse-visitor"></span>
            <span class="speedora-marker-halo-visitor"></span>
            <span class="speedora-marker-core-visitor"></span>
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -16],
      }),
    []
  );

  const serverIcon = useMemo(
    () =>
      L.divIcon({
        className: "speedora-custom-marker",
        html: `
          <div class="speedora-marker-wrapper" aria-hidden="true">
            <span class="speedora-marker-pulse-server"></span>
            <span class="speedora-marker-halo-server"></span>
            <span class="speedora-marker-core-server"></span>
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -16],
      }),
    []
  );

  const curvePoints = useMemo(() => {
    if (
      hasVisitor &&
      hasServer &&
      visitorLocation.lat !== null &&
      visitorLocation.lon !== null &&
      serverLocation?.lat !== null &&
      serverLocation?.lon !== null &&
      serverLocation
    ) {
      return buildCurvedPath(
        visitorLocation.lat,
        visitorLocation.lon,
        serverLocation.lat,
        serverLocation.lon
      );
    }
    return null;
  }, [hasVisitor, hasServer, visitorLocation.lat, visitorLocation.lon, serverLocation]);

  const initialCenter: [number, number] =
    hasServer && serverLocation?.lat != null && serverLocation?.lon != null
      ? [serverLocation.lat, serverLocation.lon]
      : [visitorLocation.lat ?? 0, visitorLocation.lon ?? 0];

  const visitorPlace = [visitorLocation.city, visitorLocation.country]
    .filter(Boolean)
    .join(", ");
  const serverPlace = [serverLocation?.city, serverLocation?.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="speedora-leaflet-map relative h-[320px] w-full sm:h-[380px] lg:h-[420px]">
      <style>{MAP_STYLES}</style>
      <MapContainer
        center={initialCenter}
        zoom={8}
        scrollWheelZoom={true}
        zoomControl={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={18}
        />
        <MapViewportController
          visitorLat={visitorLocation.lat}
          visitorLon={visitorLocation.lon}
          serverLat={serverLocation?.lat ?? null}
          serverLon={serverLocation?.lon ?? null}
        />

        {/* Curved Animated Connection Line (Visitor -> Cloudflare Server) */}
        {curvePoints && (
          <>
            <Polyline
              positions={curvePoints}
              pathOptions={{
                color: "#38bdf8",
                weight: 3.5,
                opacity: 0.2,
                lineCap: "round",
              }}
            />
            <Polyline
              positions={curvePoints}
              pathOptions={{
                color: "#93c5fd",
                weight: 2.2,
                opacity: 0.88,
                dashArray: "7 17",
                lineCap: "round",
                className: "speedora-connection-pulse",
              }}
            />
          </>
        )}

        {/* POINT A: Visitor Location */}
        {hasVisitor && visitorLocation.lat !== null && visitorLocation.lon !== null && (
          <Marker position={[visitorLocation.lat, visitorLocation.lon]} icon={visitorIcon}>
            <Popup>
              <div className="min-w-[155px] space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#38bdf8]">Your Location</span>
                  <span className="rounded bg-[#38bdf8]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#7dd3fc]">
                    {visitorLocation.source === "gps" ? "Browser GPS" : "IP Approx."}
                  </span>
                </div>
                {visitorPlace && <p className="text-slate-200">{visitorPlace}</p>}
                <p className="font-mono text-[11px] text-slate-400">
                  {visitorLocation.lat.toFixed(4)}°, {visitorLocation.lon.toFixed(4)}°
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* POINT B: Connected Cloudflare Edge Server */}
        {hasServer && serverLocation?.lat != null && serverLocation?.lon != null && (
          <Marker position={[serverLocation.lat, serverLocation.lon]} icon={serverIcon}>
            <Popup>
              <div className="min-w-[165px] space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#ff858d]">Connected Server</span>
                  {serverLocation.colo && (
                    <span className="rounded bg-[#f45b69]/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#ff858d]">
                      {serverLocation.colo}
                    </span>
                  )}
                </div>
                <p className="text-slate-200">
                  {serverPlace || "Cloudflare Edge Data Center"}
                </p>
                <p className="font-mono text-[11px] text-slate-400">
                  {serverLocation.lat.toFixed(4)}°, {serverLocation.lon.toFixed(4)}°
                </p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
