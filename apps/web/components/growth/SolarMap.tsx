"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import type { Map as MLMap, GeoJSONSource, MapLayerMouseEvent, MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

/*
  MapLibre GL stage for the Growth Lab. Base map: OpenFreeMap (OpenStreetMap data, no key).
  Our own layers: OSM buildings extruded, ground shadows from the sun, the selected roof,
  panels, and drawing overlays. Lighting follows the computed sun position.
*/

export type FC = GeoJSON.FeatureCollection;

export type SolarMapHandle = {
  flyTo: (lng: number, lat: number, zoom?: number) => void;
};

const STYLE = "https://tiles.openfreemap.org/styles/liberty";

export const SolarMap = forwardRef<
  SolarMapHandle,
  {
    center: [number, number];
    buildings: FC;
    shadows: FC;
    panels: FC;
    selection: FC;
    drawing: FC;
    sun: { azimuth: number; altitude: number };
    onBuildingClick: (id: number | string, lngLat: [number, number]) => void;
    onMapClick: (lngLat: [number, number]) => void;
    drawMode: boolean;
    onReady?: () => void;
    onError?: (msg: string) => void;
  }
>(function SolarMap(p, ref) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const ready = useRef(false);
  const cb = useRef(p);
  cb.current = p;

  useImperativeHandle(ref, () => ({
    flyTo: (lng, lat, zoom = 17) => map.current?.flyTo({ center: [lng, lat], zoom, pitch: 55, bearing: -20, speed: 0.9 }),
  }));

  useEffect(() => {
    if (!el.current) return;
    // the worker is served as a static module (bundlers cannot resolve MapLibre's worker URL)
    maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker-6.20.0.mjs");
    const m = new maplibregl.Map({
      container: el.current,
      style: STYLE,
      center: cb.current.center,
      zoom: 16.4,
      pitch: 55,
      bearing: -20,
      maxPitch: 75,
      attributionControl: { compact: true },
    });
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
    m.on("error", (e: { error?: { message?: string } }) => cb.current.onError?.(String(e.error?.message ?? "Map error")));
    m.on("load", () => {
      // hide the base style's own buildings; ours carry the analysis
      for (const l of m.getStyle().layers ?? []) if (l.id.includes("building")) m.setLayoutProperty(l.id, "visibility", "none");
      // natural ground: satellite colour under the streets, no icons or borders in the way
      const layers = m.getStyle().layers ?? [];
      for (const l of layers) {
        if (/^poi|boundary|shield|arrow|label_(country|state)/.test(l.id)) m.setLayoutProperty(l.id, "visibility", "none");
        if (l.id === "background" && l.type === "background") m.setPaintProperty(l.id, "background-color", "#a39d87");
        if (/residential/.test(l.id) && l.type === "fill") m.setPaintProperty(l.id, "fill-opacity", 0.12);
        if (/wood|grass|park$|pitch/.test(l.id) && l.type === "fill") { m.setPaintProperty(l.id, "fill-color", "#5f7a47"); m.setPaintProperty(l.id, "fill-opacity", 0.55); }
        if (l.type === "line" && /^(road|bridge|tunnel)_/.test(l.id) && !/rail/.test(l.id)) m.setPaintProperty(l.id, "line-color", /casing/.test(l.id) ? "#45443f" : /motorway|trunk|primary/.test(l.id) ? "#7d7a70" : "#8f8b7e");
        if (l.type === "symbol" && /label|highway-name/.test(l.id)) { m.setPaintProperty(l.id, "text-color", "#ffffff"); m.setPaintProperty(l.id, "text-halo-color", "#20261f"); m.setPaintProperty(l.id, "text-halo-width", 1.5); }
      }
      m.addSource("sat", { type: "raster", tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"], tileSize: 256, maxzoom: 14, attribution: '<a href="https://s2maps.eu">Sentinel-2 cloudless</a> by EOX (modified Copernicus data 2016, 2017)' });
      m.addLayer({ id: "sat", type: "raster", source: "sat", paint: { "raster-opacity": 0.82, "raster-brightness-min": 0.16, "raster-contrast": 0.05 } }, layers[1]?.id);
      m.setSky({ "sky-color": "#6fb0e6", "horizon-color": "#e2edf2", "fog-color": "#c9d6d8", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.5, "fog-ground-blend": 0.7 });
      const empty: FC = { type: "FeatureCollection", features: [] };
      m.addSource("shadows", { type: "geojson", data: empty });
      m.addSource("bld", { type: "geojson", data: cb.current.buildings });
      m.addSource("sel", { type: "geojson", data: empty });
      m.addSource("panels", { type: "geojson", data: empty });
      m.addSource("draw", { type: "geojson", data: empty });
      m.addLayer({ id: "shadows", type: "fill", source: "shadows", paint: { "fill-color": "#10151c", "fill-opacity": 0.5 } });
      m.addLayer({
        id: "bld",
        type: "fill-extrusion",
        source: "bld",
        paint: {
          "fill-extrusion-color": ["case", ["boolean", ["feature-state", "hover"], false], "#f4ead2", ["match", ["%", ["to-number", ["id"], 0], 5], 0, "#d8cdb8", 1, "#c9b29b", 2, "#bfc4c4", 3, "#dcd8cd", "#c7a68c"]],
          "fill-extrusion-height": ["coalesce", ["get", "h"], 8],
          "fill-extrusion-opacity": 0.92,
          "fill-extrusion-vertical-gradient": true,
        },
      });
      m.addLayer({ id: "sel", type: "fill-extrusion", source: "sel", paint: { "fill-extrusion-color": "#9aae90", "fill-extrusion-height": ["+", ["get", "h"], 0.15], "fill-extrusion-base": ["get", "h"], "fill-extrusion-opacity": 0.95 } });
      m.addLayer({ id: "panels", type: "fill-extrusion", source: "panels", paint: { "fill-extrusion-color": ["case", ["boolean", ["get", "shaded"], false], "#5a4a3c", "#243746"], "fill-extrusion-height": ["+", ["get", "h"], 0.55], "fill-extrusion-base": ["+", ["get", "h"], 0.2], "fill-extrusion-opacity": 1 } });
      m.addLayer({ id: "draw-fill", type: "fill", source: "draw", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": ["case", ["==", ["get", "kind"], "exclude"], "#c46b5a", "#74e3c4"], "fill-opacity": 0.25 } });
      m.addLayer({ id: "draw-line", type: "line", source: "draw", paint: { "line-color": ["case", ["==", ["get", "kind"], "exclude"], "#c46b5a", "#74e3c4"], "line-width": 2 } });
      m.addLayer({ id: "draw-pts", type: "circle", source: "draw", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": 4, "circle-color": "#e6efeb", "circle-stroke-color": "#0b1110", "circle-stroke-width": 1 } });

      let hovered: string | number | null = null;
      m.on("mousemove", "bld", (e: MapLayerMouseEvent) => {
        const f = e.features?.[0];
        if (!f) return;
        if (hovered !== null) m.setFeatureState({ source: "bld", id: hovered }, { hover: false });
        hovered = f.id ?? null;
        if (hovered !== null) m.setFeatureState({ source: "bld", id: hovered }, { hover: true });
        m.getCanvas().style.cursor = cb.current.drawMode ? "crosshair" : "pointer";
      });
      m.on("mouseleave", "bld", () => {
        if (hovered !== null) m.setFeatureState({ source: "bld", id: hovered }, { hover: false });
        hovered = null;
        m.getCanvas().style.cursor = cb.current.drawMode ? "crosshair" : "";
      });
      m.on("click", (e: MapMouseEvent) => {
        if (cb.current.drawMode) {
          cb.current.onMapClick([e.lngLat.lng, e.lngLat.lat]);
          return;
        }
        const f = m.queryRenderedFeatures(e.point, { layers: ["bld"] })[0];
        if (f && f.id != null) cb.current.onBuildingClick(f.id, [e.lngLat.lng, e.lngLat.lat]);
      });
      ready.current = true;
      cb.current.onReady?.();
      sync();
    });
    return () => {
      ready.current = false;
      m.remove();
      map.current = null;
    };
  }, []);

  const sync = () => {
    const m = map.current;
    if (!m || !ready.current) return;
    (m.getSource("bld") as GeoJSONSource | undefined)?.setData(cb.current.buildings);
    (m.getSource("shadows") as GeoJSONSource | undefined)?.setData(cb.current.shadows);
    (m.getSource("sel") as GeoJSONSource | undefined)?.setData(cb.current.selection);
    (m.getSource("panels") as GeoJSONSource | undefined)?.setData(cb.current.panels);
    (m.getSource("draw") as GeoJSONSource | undefined)?.setData(cb.current.drawing);
    const { azimuth, altitude } = cb.current.sun;
    const up = Math.max(0, altitude);
    m.setLight({
      anchor: "map",
      position: [1.5, azimuth, Math.max(5, 90 - up)],
      color: up < 12 ? "#ffcf9e" : "#fff6e6",
      intensity: up <= 0 ? 0.15 : 0.25 + 0.5 * Math.sin((up * Math.PI) / 180),
    });
  };

  useEffect(sync, [p.buildings, p.shadows, p.selection, p.panels, p.drawing, p.sun]);
  useEffect(() => {
    const c = map.current?.getCanvas();
    if (c) c.style.cursor = p.drawMode ? "crosshair" : "";
  }, [p.drawMode]);

  return <div ref={el} className="h-full w-full" aria-label="Map of the factory area with 3D buildings" />;
});
