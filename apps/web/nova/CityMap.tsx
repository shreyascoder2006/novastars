"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MLMap, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ArrowsOutSimple, Buildings, Cube } from "@phosphor-icons/react";
import type { ClusterRow } from "./api";
import { num } from "./format";

type Props = { clusters: ClusterRow[]; selected: string | null; onSelect: (id: string) => void };

/*
  Real ground, no key: Sentinel-2 satellite imagery (EOX, 2016 layer, CC BY 4.0), Mapterhorn
  elevation for the relief, and OpenFreeMap for roads, place names and 3D buildings. National
  borders are left out on purpose: this map only covers Gujarat.
*/
const STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    sat: { type: "raster", tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"], tileSize: 256, maxzoom: 14, attribution: '<a href="https://s2maps.eu">Sentinel-2 cloudless</a> by EOX (modified Copernicus data 2016, 2017)' },
dem: { type: "raster-dem", tiles: ["https://tiles.mapterhorn.com/{z}/{x}/{y}.webp"], tileSize: 512, maxzoom: 12, encoding: "terrarium", attribution: '<a href="https://mapterhorn.com/attribution">© Mapterhorn</a>' },
    osm: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
  },
  sky: { "sky-color": "#5c9fd6", "horizon-color": "#d8e8f2", "fog-color": "#bcd3e0", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.75 },
  layers: [
    { id: "sat", type: "raster", source: "sat", paint: { "raster-saturation": -0.12, "raster-contrast": 0.06, "raster-brightness-min": 0.06 } },
    { id: "relief", type: "hillshade", source: "dem", paint: { "hillshade-exaggeration": 0.42, "hillshade-shadow-color": "#0c1c24", "hillshade-highlight-color": "#fff3d6" } },
    { id: "road-case", type: "line", source: "osm", "source-layer": "transportation", filter: ["match", ["get", "class"], ["motorway", "trunk", "primary"], true, false], minzoom: 7, paint: { "line-color": "#1c2a2c", "line-opacity": 0.5, "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 7, 1.2, 14, 9] } },
    { id: "road", type: "line", source: "osm", "source-layer": "transportation", filter: ["match", ["get", "class"], ["motorway", "trunk", "primary"], true, false], minzoom: 7, paint: { "line-color": "#ffe3a3", "line-opacity": 0.75, "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 7, 0.5, 14, 5] } },
    { id: "street", type: "line", source: "osm", "source-layer": "transportation", filter: ["match", ["get", "class"], ["secondary", "tertiary", "minor", "service"], true, false], minzoom: 11.5, paint: { "line-color": "#ffffff", "line-opacity": 0.4, "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 11.5, 0.4, 16, 5] } },
    { id: "buildings", type: "fill-extrusion", source: "osm", "source-layer": "building", minzoom: 12.5, paint: { "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 6], 3, "#d9d2c4", 20, "#c6d0d6", 60, "#a9bac6"], "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6], "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0], "fill-extrusion-opacity": 0.94 } },
    { id: "places", type: "symbol", source: "osm", "source-layer": "place", filter: ["match", ["get", "class"], ["city", "town"], true, false], minzoom: 9, layout: { "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]], "text-font": ["Noto Sans Regular"], "text-size": ["interpolate", ["linear"], ["zoom"], 6, 11, 12, 16], "text-padding": 14 }, paint: { "text-color": "#ffffff", "text-halo-color": "#0c1c24", "text-halo-width": 1.4, "text-opacity": 0.85 } },
  ],
};

/** Coral when the footprint is mostly fuel, blue when it is mostly electricity. */
function shareColor(share: number) {
  const t = Math.max(0, Math.min(1, share / 0.6));
  const a = [255, 106, 72];
  const b = [58, 160, 255];
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

const ring = (lon: number, lat: number, km: number) => Array.from({ length: 33 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  return [lon + (Math.cos(a) * km) / (111 * Math.cos((lat * Math.PI) / 180)), lat + (Math.sin(a) * km) / 111];
});

/** Column height follows emissions; withheld clusters are a flat grey disc. */
function columns(clusters: ClusterRow[], selected: string | null, rise: number): GeoJSON.FeatureCollection {
  const max = Math.max(1, ...clusters.map((c) => c.total_tco2e ?? 0));
  return {
    type: "FeatureCollection",
    features: clusters.map((c) => ({
      type: "Feature",
      properties: { id: c.id, color: c.suppressed ? "#8c9a96" : c.id === selected ? "#3ee6b0" : shareColor(c.scope2_share ?? 0), h: c.suppressed ? 1200 * rise : (5000 + 62000 * ((c.total_tco2e ?? 0) / max)) * rise },
      geometry: { type: "Polygon", coordinates: [ring(c.lon, c.lat, c.id === selected ? 8.5 : 7)] },
    })),
  };
}

const HOME = { center: [71.9, 22.05] as [number, number], zoom: 6.85, pitch: 52, bearing: -14 };

export default function CityMap({ clusters, selected, onSelect }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const markers = useRef(new Map<string, HTMLButtonElement>());
  const cb = useRef({ clusters, selected, onSelect });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [close, setClose] = useState(false);
  const [flat, setFlat] = useState(false);

  useEffect(() => { cb.current = { clusters, selected, onSelect }; }, [clusters, selected, onSelect]);

  useEffect(() => {
    if (!el.current) return;
    maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker-6.20.0.mjs");
    const pins = markers.current;
    const m = new maplibregl.Map({ container: el.current, style: STYLE, ...HOME, zoom: HOME.zoom - (el.current.clientWidth < 600 ? 1.1 : 0.5), pitch: 0, bearing: 0, maxPitch: 72, minZoom: 4.5, maxZoom: 16, maxBounds: [[60, 14], [84, 31]], cooperativeGestures: true, attributionControl: { compact: true } });
    map.current = m;
    let frame = 0;
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
    m.on("error", () => { if (!m.loaded()) setFailed(true); });
    m.on("load", () => {
      setFailed(false);
      m.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
      m.setTerrain({ source: "dem", exaggeration: 1.6 });
      m.addSource("cols", { type: "geojson", data: columns(cb.current.clusters, cb.current.selected, 0) });
      m.addLayer({ id: "cols", type: "fill-extrusion", source: "cols", maxzoom: 10.5, paint: { "fill-extrusion-color": ["get", "color"], "fill-extrusion-height": ["get", "h"], "fill-extrusion-opacity": 0.88, "fill-extrusion-vertical-gradient": true } });
      m.on("click", "cols", (e) => { const id = e.features?.[0]?.properties?.id; if (id) cb.current.onSelect(String(id)); });
      m.on("mouseenter", "cols", () => { m.getCanvas().style.cursor = "pointer"; });
      m.on("mouseleave", "cols", () => { m.getCanvas().style.cursor = ""; });
      for (const c of cb.current.clusters) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "map-pin";
        b.addEventListener("click", (e) => { e.stopPropagation(); cb.current.onSelect(c.id); });
        pins.set(c.id, b);
        new maplibregl.Marker({ element: b, anchor: "top", offset: [0, 8] }).setLngLat([c.lon, c.lat]).addTo(m);
      }
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      m.easeTo({ ...HOME, zoom: HOME.zoom - (m.getContainer().clientWidth < 600 ? 1 : 0), duration: still ? 0 : 2600 });
      const t0 = performance.now();
      const grow = () => {
        const t = still ? 1 : Math.min(1, (performance.now() - t0) / 2200);
        (m.getSource("cols") as GeoJSONSource | undefined)?.setData(columns(cb.current.clusters, cb.current.selected, 1 - (1 - t) ** 3));
        if (t < 1) frame = requestAnimationFrame(grow);
        else setReady(true);
      };
      grow();
    });
    return () => { cancelAnimationFrame(frame); m.remove(); map.current = null; pins.clear(); };
  }, []);

  useEffect(() => {
    if (ready) (map.current?.getSource("cols") as GeoJSONSource | undefined)?.setData(columns(clusters, selected, 1));
    for (const c of clusters) {
      const b = markers.current.get(c.id);
      if (!b) continue;
      const value = document.createElement("b");
      value.textContent = c.suppressed ? "Withheld" : `${num(c.total_tco2e ?? 0)} t`;
      b.replaceChildren(document.createTextNode(c.name), value);
      b.setAttribute("aria-pressed", String(c.id === selected));
    }
  }, [clusters, selected, ready]);

  const here = clusters.find((c) => c.id === selected);
  const visit = () => { if (here) { setClose(true); setFlat(false); map.current?.flyTo({ center: [here.lon, here.lat], zoom: 13.6, pitch: 62, bearing: 24, duration: 4200, essential: false }); } };
  const home = () => { setClose(false); setFlat(false); map.current?.flyTo({ ...HOME, duration: 2600 }); };
  const tilt = () => { setFlat(!flat); map.current?.easeTo({ pitch: flat ? 55 : 0, bearing: flat ? -14 : 0, duration: 900 }); };
  const btn = "inline-flex h-11 items-center gap-2 rounded-full bg-[#0b1513]/85 px-4 text-[14px] font-medium text-white backdrop-blur-md transition-colors hover:bg-[#0b1513]";

  return (
    <div className="relative h-[460px] overflow-hidden rounded-[18px] bg-[#16303a] md:h-[660px]">
      <div ref={el} className={clsx("h-full w-full", close && "map-close")} aria-label="Satellite map of Gujarat's industrial clusters" />
      <div className="absolute left-4 top-4 flex flex-wrap gap-2">
        {close ? <button type="button" onClick={home} className={btn}><ArrowsOutSimple size={17} /> All clusters</button> : here ? <button type="button" onClick={visit} className={clsx(btn, "!bg-white !text-ink")}><Buildings size={17} weight="fill" /> Fly to {here.name}</button> : null}
        <button type="button" onClick={tilt} className={btn} aria-pressed={!flat}><Cube size={17} /> {flat ? "3D" : "Flat"}</button>
      </div>
      {failed ? <p role="alert" className="absolute inset-x-4 bottom-12 rounded-[14px] bg-[#0b1513]/90 px-4 py-3 text-[14px] text-white">The map needs an internet connection. The table below still works.</p> : null}
    </div>
  );
}
