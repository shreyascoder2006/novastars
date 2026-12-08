// Typed access to the Noonshift FastAPI service. The browser calls /core/* on its own origin,
// which next.config.ts rewrites to the API's /api/*.

export type Metrics = {
  load_kwh: number;
  grid_kwh: number;
  solar_available_kwh: number;
  solar_to_site_kwh: number;
  solar_exported_kwh: number;
  solar_curtailed_kwh: number;
  battery_discharged_kwh: number;
  peak_grid_kw: number;
  energy_cost_inr: number;
  demand_cost_inr: number;
  export_revenue_inr: number;
  battery_wear_inr: number;
  stored_energy_adjustment_inr: number;
  total_cost_inr: number;
  kg_co2e: number;
  grid_share: number;
};

export type Series = {
  grid_kw: number[];
  export_kw: number[];
  pv_used_kw: number[];
  charge_kw: number[];
  discharge_kw: number[];
  soc_kwh: number[];
};

export type ScenarioKey = "grid_only" | "solar_only" | "naive_battery" | "optimized";

export type Provenance = { input: string; kind: "simulated" | "calculated" | "observed" | "inferred"; basis: string };

export type SimResult = {
  hours: number[];
  inputs: { load_kw: number[]; solar_kw: number[]; price_inr_per_kwh: number[]; ci_kg_per_kwh: number[] };
  scenarios: Record<ScenarioKey, { metrics: Metrics; series: Series }>;
  deltas: {
    cost_saved_per_day_inr: number;
    kg_co2e_avoided_per_day: number;
    peak_reduction_kw: number;
    peak_reduction_pct: number;
    optimizer_vs_naive_cost_inr: number;
    optimizer_vs_naive_kg_co2e: number;
  };
  solar_yield_kwh_per_kwp_day: number;
  source: { kind: string; name: string; daily_kwh: number; notes: string[]; breakdown: Breakdown | null };
  indicative_annual: { basis: string; cost_saved_inr: number; tco2e_avoided: number };
  provenance: Provenance[];
};

export type Breakdown = { productive_kwh: number; idle_kwh: number; off_hour_kwh: number; total_kwh: number; no_work_share: number };

export type SourceInfo = {
  kind: string;
  name: string;
  daily_kwh: number;
  peak_kw: number;
  notes: string[];
  breakdown: Breakdown | null;
  suggested: { solar_kwp: number; battery_kwh: number; battery_kw: number };
};

export type SimRequest = {
  source: { type: "demo_plant" | "factory" | "custom"; daily_kwh?: number; factory_id?: string; efficiency_fixes?: boolean };
  solar_kwp: number;
  battery_kwh: number;
  battery_kw: number;
  month: number;
  carbon_shadow_inr_per_kg: number;
  demand_inr_per_kva_month: number;
  grid_charging: boolean;
  tariff?: { start_h: number; end_h: number; price: number }[];
};

export type FactoryLite = { id: string; name: string; cluster_id: string; sector: string; total_co2e_tpy: number };

export type ClusterRow = {
  id: string;
  name: string;
  district: string;
  lat: number;
  lon: number;
  dominant_sectors: string;
  factory_count: number;
  suppressed: boolean;
  scope1_tco2e?: number;
  scope2_tco2e?: number;
  total_tco2e?: number;
  scope2_share?: number;
  electricity_mwh?: number;
  microgrid?: {
    solar_kwp: number;
    battery_kwh: number;
    battery_kw: number;
    cost_saved_inr_per_year: number;
    tco2e_avoided_per_year: number;
    peak_reduction_pct: number;
    share_of_scope2_avoided: number;
  };
};

export type CityOverview = {
  period_months: number;
  min_cell: number;
  assumptions: { solar_share: number; battery_share: number };
  totals: {
    factories: number;
    tco2e: number;
    scope1_tco2e: number;
    scope2_tco2e: number;
    microgrid_tco2e_avoided_per_year: number;
    microgrid_cost_saved_inr_per_year: number;
  };
  clusters: ClusterRow[];
  notes: string[];
};

export type Ledger = {
  factory: { id: string; name: string; cluster_id: string; sector: string; output_tonnes_per_year: number | null; data_source: string };
  period_months: number;
  totals: { scope1_tco2e: number; scope2_tco2e: number; total_tco2e: number; scope2_share: number; kgco2e_per_tonne_output: number | null };
  monthly: { month: string; scope1_tco2e: number; scope2_tco2e: number }[];
  fuels: { fuel: string; scope: number; tco2e: number; emission_factor: number; source: string }[];
  microgrid: {
    sizing: { solar_kwp: number; battery_kwh: number; battery_kw: number };
    tco2e_avoided_per_year: number;
    cost_saved_inr_per_year: number;
    scope2_after_tco2e_per_year: number;
    basis: string;
  } | null;
  method: string;
};

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path.replace(/^\/api(?=\/)/, "/core"), { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch {
      /* keep statusText */
    }
    throw new Error(`${res.status}: ${detail}`);
  }
  return res.json() as Promise<T>;
}

export const simulate = (body: SimRequest, signal?: AbortSignal) =>
  api<SimResult>("/api/microgrid/simulate", { method: "POST", body: JSON.stringify(body), signal });

export const sourceInfo = (type: string, factoryId?: string, fixes?: boolean) => {
  const q = new URLSearchParams({ type });
  if (factoryId) q.set("factory_id", factoryId);
  if (fixes) q.set("efficiency_fixes", "true");
  return api<SourceInfo>(`/api/microgrid/source?${q}`);
};

export const cityOverview = (solarShare = 0.3, batteryShare = 0.12) =>
  api<CityOverview>(`/api/city/overview?solar_share=${solarShare}&battery_share=${batteryShare}`);

export const factories = () => api<FactoryLite[]>("/api/factories/summary");
export const ledger = (id: string) => api<Ledger>(`/api/carbon/factories/${encodeURIComponent(id)}/ledger`);

export type WaveData = { cluster: { id: string; name: string; lat: number; lon: number }; omitted: number; factories: { id: string; name: string; sector: string | null; daily_kwh: number }[] };
export const clusterWave = (id: string) => api<WaveData>(`/api/city/clusters/${encodeURIComponent(id)}/wave`);
