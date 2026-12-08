import { useEffect } from "react";
import { TileLayer, useMap } from "react-leaflet";

/** Satellite ground for the Leaflet maps, refitted whenever its panel changes size. */
export function Ground() {
  const map = useMap();
  useEffect(() => {
    const box = new ResizeObserver(() => map.invalidateSize());
    box.observe(map.getContainer());
    return () => box.disconnect();
  }, [map]);
  return <TileLayer url="https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg" maxNativeZoom={14} attribution='<a href="https://s2maps.eu">Sentinel-2 cloudless</a> by EOX (modified Copernicus data 2016, 2017)' />;
}
