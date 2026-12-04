"use client";

import { useEffect, useRef, useState } from "react";
import Map, { Marker, Source, Layer, MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { setWorkerUrl } from "maplibre-gl";
import type { GeoJsonFeature } from "@/lib/geoUtils";

setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString()
);

const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

type GeoJsonCollection = {
  type: "FeatureCollection";
  features: GeoJsonFeature[];
};

type MapaSelectorProps = {
  position: { lat: number; lng: number } | null;
  setPosition: (pos: { lat: number; lng: number }) => void;
};

export default function MapaSelector({ position, setPosition }: MapaSelectorProps) {
  const mapRef = useRef<MapRef>(null);
  const [geoData, setGeoData] = useState<GeoJsonCollection | null>(null);
  const [viewState, setViewState] = useState({
    longitude: position?.lng ?? -75.015,
    latitude: position?.lat ?? -9.19,
    zoom: position ? 14 : 4.5,
  });

  useEffect(() => {
    fetch("/peru-distritos.geojson")
      .then((res) => res.json())
      .then((data) => setGeoData(data))
      .catch((err) => console.error("Error cargando GeoJSON:", err));
  }, []);

  useEffect(() => {
    if (!position) return;
    const map = mapRef.current;
    if (map) {
      map.flyTo({
        center: [position.lng, position.lat],
        zoom: Math.max(map.getZoom(), 14),
        duration: 850,
      });
    } else {
      setViewState({
        longitude: position.lng,
        latitude: position.lat,
        zoom: 14,
      });
    }
  }, [position]);

  const handleMapClick = (e: { lngLat: { lng: number; lat: number } }) => {
    setPosition({ lat: e.lngLat.lat, lng: e.lngLat.lng });
  };

  return (
    <div className="w-full h-full relative z-0">
      <Map
        ref={mapRef}
        {...viewState}
        onMove={(evt) => setViewState(evt.viewState)}
        onClick={handleMapClick}
        mapStyle={MAP_STYLE}
        style={{ width: "100%", height: "100%" }}
        cursor="crosshair"
      >
        {/* Bordes de los distritos del Perú (igual que el Dashboard) */}
        {geoData && (
          <Source id="distritos-selector" type="geojson" data={geoData}>
            <Layer
              id="distritos-selector-borde"
              type="line"
              paint={{
                "line-color": "#9ca3af",
                "line-width": 0.8,
                "line-opacity": 0.5,
              }}
            />
          </Source>
        )}

        {/* Pin seleccionado */}
        {position && (
          <Marker longitude={position.lng} latitude={position.lat} anchor="bottom">
            <div className="relative inline-flex items-center justify-center text-[#EF4444] drop-shadow-md pointer-events-none">
              <span className="absolute top-[7px] w-4 h-4 rounded-full bg-white" />
              <i className="fi fi-ss-map-marker-check relative text-[32px] leading-none" />
            </div>
          </Marker>
        )}
      </Map>
    </div>
  );
}
