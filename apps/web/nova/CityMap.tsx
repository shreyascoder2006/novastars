"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { ClusterRow } from "./api";
import { num, pct } from "./format";

type Props = { clusters: ClusterRow[]; selected: string | null; onSelect: (id: string) => void };

/** Scope 2 share as colour: coral when the footprint is mostly fuel, sky blue when it is mostly electricity. */
function shareColor(share: number) {
  const t = Math.max(0, Math.min(1, share / 0.6));
  const a = [255, 122, 92];
  const b = [90, 184, 255];
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}

function Focus({ clusters, selected }: { clusters: ClusterRow[]; selected: string | null }) {
  const map = useMap();
  useEffect(() => {
    const c = clusters.find((x) => x.id === selected);
    if (c) map.flyTo([c.lat, c.lon], Math.max(map.getZoom(), 7), { duration: 0.8 });
  }, [selected, clusters, map]);
  return null;
}

export default function CityMap({ clusters, selected, onSelect }: Props) {
  const max = Math.max(1, ...clusters.map((c) => c.total_tco2e ?? 0));
  return (
    <MapContainer center={[22.4, 71.6]} zoom={6.75} zoomSnap={0.25} scrollWheelZoom={false} className="h-[600px] w-full rounded-[16px]" attributionControl>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
      <Focus clusters={clusters} selected={selected} />
      {clusters.map((c) => {
        const r = c.suppressed ? 7 : 9 + 30 * Math.sqrt((c.total_tco2e ?? 0) / max);
        const color = c.suppressed ? "#6f807a" : shareColor(c.scope2_share ?? 0);
        const on = c.id === selected;
        return (
          <CircleMarker
            key={c.id}
            center={[c.lat, c.lon]}
            radius={r}
            eventHandlers={{ click: () => onSelect(c.id) }}
            pathOptions={{
              color: on ? "#3ee6b0" : color,
              weight: on ? 3 : 1.5,
              fillColor: color,
              fillOpacity: c.suppressed ? 0.12 : on ? 0.55 : 0.35,
              dashArray: c.suppressed ? "3 4" : undefined,
            }}
          >
            <Tooltip direction="top" offset={[0, -r]} opacity={1}>
              <div className="text-[12px]">
                <div className="font-semibold">{c.name}</div>
                {c.suppressed ? (
                  <div>{c.factory_count} factories · numbers withheld</div>
                ) : (
                  <div>
                    {num(c.total_tco2e ?? 0)} tCO₂e · Scope 2 {pct(c.scope2_share ?? 0)}
                  </div>
                )}
              </div>
            </Tooltip>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
