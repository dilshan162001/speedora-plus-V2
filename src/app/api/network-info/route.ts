import { NextRequest, NextResponse } from "next/server";

export interface ServerLocation {
  city: string | null;
  region: string | null;
  country: string | null;
  lat: number | null;
  lon: number | null;
  colo: string | null;
}

export interface NetworkInfoResponse {
  ip: string;
  city: string | null;
  region: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  isp: string | null;
  colo: string | null;
  serverLocation: ServerLocation | null;
}

function isValidCoord(val: unknown, min: number, max: number): val is number {
  return typeof val === "number" && Number.isFinite(val) && val >= min && val <= max;
}

function parseHeaderCoord(raw: string | null, min: number, max: number): number | null {
  if (!raw) return null;
  const num = Number(raw);
  return isValidCoord(num, min, max) ? num : null;
}

export async function GET(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const ip =
    forwardedFor?.split(",")[0]?.trim() ||
    realIp?.trim() ||
    "Local / Unknown";

  const city = request.headers.get("x-vercel-ip-city");
  const region = request.headers.get("x-vercel-ip-country-region");
  const country = request.headers.get("x-vercel-ip-country");
  const latitude = parseHeaderCoord(request.headers.get("x-vercel-ip-latitude"), -90, 90);
  const longitude = parseHeaderCoord(request.headers.get("x-vercel-ip-longitude"), -180, 180);

  let serverLocation: ServerLocation | null = null;
  let coloLabel: string | null = null;

  try {
    const cfRes = await fetch("https://speed.cloudflare.com/meta", {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (cfRes.ok) {
      const cf = (await cfRes.json()) as {
        colo?:
          | string
          | {
              iata?: unknown;
              lat?: unknown;
              lon?: unknown;
              cca2?: unknown;
              region?: unknown;
              city?: unknown;
            };
      };

      if (typeof cf.colo === "string" && cf.colo.trim()) {
        const code = cf.colo.trim().toUpperCase();
        coloLabel = code;
        serverLocation = {
          city: null,
          region: null,
          country: null,
          lat: null,
          lon: null,
          colo: code,
        };

        // Look up Cloudflare's official data center directory by colo code
        try {
          const locRes = await fetch("https://speed.cloudflare.com/locations", {
            cache: "force-cache",
            signal: AbortSignal.timeout(2500),
          });
          if (locRes.ok) {
            const locations = (await locRes.json()) as Array<{
              iata?: unknown;
              lat?: unknown;
              lon?: unknown;
              cca2?: unknown;
              region?: unknown;
              city?: unknown;
            }>;
            const match = Array.isArray(locations)
              ? locations.find(
                  (item) =>
                    typeof item.iata === "string" &&
                    item.iata.toUpperCase() === code
                )
              : undefined;
            if (match) {
              serverLocation = {
                city: typeof match.city === "string" && match.city ? match.city : null,
                region:
                  typeof match.region === "string" && match.region ? match.region : null,
                country: typeof match.cca2 === "string" && match.cca2 ? match.cca2 : null,
                lat: isValidCoord(match.lat, -90, 90) ? match.lat : null,
                lon: isValidCoord(match.lon, -180, 180) ? match.lon : null,
                colo: code,
              };
            }
          }
        } catch {
          // Keep colo code without inventing coordinates
        }
      } else if (typeof cf.colo === "object" && cf.colo !== null) {
        const code =
          typeof cf.colo.iata === "string" && cf.colo.iata
            ? cf.colo.iata.toUpperCase()
            : null;
        const edgeCity = typeof cf.colo.city === "string" && cf.colo.city ? cf.colo.city : null;
        const edgeRegion =
          typeof cf.colo.region === "string" && cf.colo.region ? cf.colo.region : null;
        const edgeCountry =
          typeof cf.colo.cca2 === "string" && cf.colo.cca2 ? cf.colo.cca2 : null;
        const edgeLat = isValidCoord(cf.colo.lat, -90, 90) ? cf.colo.lat : null;
        const edgeLon = isValidCoord(cf.colo.lon, -180, 180) ? cf.colo.lon : null;

        if (code || edgeCity || edgeRegion || edgeCountry || (edgeLat !== null && edgeLon !== null)) {
          serverLocation = {
            city: edgeCity,
            region: edgeRegion,
            country: edgeCountry,
            lat: edgeLat,
            lon: edgeLon,
            colo: code,
          };
          coloLabel = [code, edgeCity].filter(Boolean).join(" • ") || edgeRegion || edgeCountry;
        }
      }
    }
  } catch {
    // Gracefully return null serverLocation if Cloudflare meta is unreachable
  }

  const payload: NetworkInfoResponse = {
    ip,
    city: city ? decodeURIComponent(city) : null,
    region: region ? decodeURIComponent(region) : null,
    country,
    latitude,
    longitude,
    isp: null,
    colo: coloLabel,
    serverLocation,
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
