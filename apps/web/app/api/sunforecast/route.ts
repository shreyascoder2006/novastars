import { NextResponse } from "next/server";
import { CITIES, clearSky } from "@/lib/noon/model";

/** Hourly sunlight for the next three days from Open-Meteo, with a labelled clear-sky fallback. Only listed cities are accepted. */
export async function GET(req: Request) {
  const city = CITIES.find((c) => c.id === new URL(req.url).searchParams.get("city"));
  if (!city) return NextResponse.json({ error: "Unknown city" }, { status: 400 });
  try {
    const q = new URLSearchParams({ latitude: String(city.lat), longitude: String(city.lon), hourly: "shortwave_radiation,cloud_cover", forecast_days: "3", timezone: "Asia/Kolkata" });
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const h = (await r.json())?.hourly;
    const ok = (a: unknown): a is number[] => Array.isArray(a) && a.length >= 72 && a.slice(0, 72).every((v) => typeof v === "number");
    if (!ok(h?.shortwave_radiation) || !ok(h?.cloud_cover) || !Array.isArray(h?.time)) throw new Error("unexpected response");
    return NextResponse.json({
      live: true,
      days: [0, 1, 2].map((d) => {
        const ghi = h.shortwave_radiation.slice(d * 24, d * 24 + 24);
        const cloud = h.cloud_cover.slice(d * 24 + 8, d * 24 + 18);
        return { date: String(h.time[d * 24]).slice(0, 10), ghi, cloud: Math.round(cloud.reduce((a: number, b: number) => a + b, 0) / cloud.length) };
      }),
    });
  } catch {
    return NextResponse.json({ live: false, days: [0, 1, 2].map((d) => ({ date: new Date(Date.now() + 5.5 * 36e5 + d * 864e5).toISOString().slice(0, 10), ghi: clearSky(), cloud: null })) });
  }
}
