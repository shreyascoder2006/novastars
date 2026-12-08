import { NextResponse } from "next/server";
import { clearSkyAt, elevation, forecastSun, type Hours } from "@/lib/autopilot/sun";

const LAT = 23.03;
const LON = 72.58;
const V = { ghi: "shortwave_radiation", cloud: "cloud_cover", low: "cloud_cover_low", high: "cloud_cover_high", temp: "temperature_2m", rh: "relative_humidity_2m", rain: "precipitation" } as const;

async function hourly(url: string) {
  const r = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()).hourly as Record<string, (number | null)[]>;
}

/** Tomorrow's sun over Ahmedabad: the live weather forecast, corrected by the trained model. */
export async function GET() {
  try {
    const day = (n: number) => new Date(Date.now() + 5.5 * 36e5 + n * 864e5).toISOString().slice(0, 10);
    const date = day(1);
    const ago = day(-1);
    const at = (d: string) => `latitude=${LAT}&longitude=${LON}&timezone=Asia%2FKolkata&start_date=${d}&end_date=${d}`;
    const [f, seen, said] = await Promise.all([
      hourly(`https://api.open-meteo.com/v1/forecast?${at(date)}&hourly=${Object.values(V).join(",")}`),
      hourly(`https://satellite-api.open-meteo.com/v1/archive?${at(ago)}&hourly=shortwave_radiation&models=eumetsat_lsa_saf_iodc`).catch(() => null),
      hourly(`https://previous-runs-api.open-meteo.com/v1/forecast?${at(ago)}&hourly=shortwave_radiation_previous_day1`).catch(() => null),
    ]);
    const h = Object.fromEntries(Object.entries(V).map(([k, v]) => [k, f[v]])) as unknown as Hours;
    if (Object.values(h).some((a) => a?.length !== 24 || a.some((v: unknown) => typeof v !== "number"))) throw new Error("unexpected response");
    let past: { k: number; bias: number } | undefined;
    if (seen && said) {
      const doy = Math.floor((Date.parse(ago) - Date.parse(`${ago.slice(0, 4)}-01-01`)) / 864e5) + 1;
      let a = 0, b = 0, c = 0, n = 0;
      for (let i = 6; i < 20; i++) {
        const s = seen.shortwave_radiation?.[i];
        const w = said.shortwave_radiation_previous_day1?.[i];
        const cs = clearSkyAt(elevation(doy, i, LAT, LON));
        if (cs > 20 && typeof s === "number" && typeof w === "number") { a += s; b += w; c += cs; n++; }
      }
      if (n >= 8) past = { k: a / c, bias: (a - b) / c };
    }
    const p = forecastSun(date, LAT, LON, h, past);
    return NextResponse.json({ date, weather: h.ghi, sun: p.p50, ...p });
  } catch {
    return NextResponse.json({ error: "No forecast right now" }, { status: 503 });
  }
}
