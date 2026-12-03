import { NextRequest, NextResponse } from "next/server";

export interface NetworkInfoResponse {
  ip: string;
  city: string | null;
  region: string | null;
  country: string | null;
  isp: string | null;
  colo: string | null;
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

  const payload: NetworkInfoResponse = {
    ip,
    city: city ? decodeURIComponent(city) : null,
    region: region ? decodeURIComponent(region) : null,
    country,
    isp: null,
    colo: null,
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
