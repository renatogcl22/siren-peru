"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Map, { Marker, Source, Layer, MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapPin, X, ExternalLink, LocateFixed } from "lucide-react";
import { setWorkerUrl } from "maplibre-gl";
import {
  BBox,
  distanceKm,
  findDistrictAtPoint,
  formatDatePE,
  formatTitleCase,
  GeoJsonFeature,
} from "@/lib/geoUtils";
import type { SelectedDistrict } from "./DistrictModal";

setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString()
);

const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

export type MapReporte = {
  id: number;
  tipo: string;
  ubicacion: string;
  descripcion: string;
  gravedad: string;
  estado: string;
  latitud: number | string | null;
  longitud: number | string | null;
  created_at?: string;
};

export type MapSearchTarget = {
  lat: number;
  lng: number;
  zoom?: number;
  bounds?: BBox;
  label?: string;
  tipo?: "region" | "provincia" | "distrito" | "ciudad";
  matchDep?: string;
  matchProv?: string;
  matchDist?: string;
  nonce?: number;
};

type GeoJsonCollection = {
  type: "FeatureCollection";
  features: GeoJsonFeature[];
};

export default function MapPeru({
  onSelectDistrict,
  buscarTarget,
  onClearTarget,
  geoData: externalGeoData,
  reportes: externalReportes,
}: {
  onSelectDistrict: (distrito: SelectedDistrict) => void;
  buscarTarget: MapSearchTarget | null;
  onClearTarget?: () => void;
  geoData?: GeoJsonCollection | null;
  reportes?: MapReporte[];
}) {
  const mapRef = useRef<MapRef>(null);
  const [geoData, setGeoData] = useState<GeoJsonCollection | null>(externalGeoData || null);
  const [reportes, setReportes] = useState<MapReporte[]>(externalReportes || []);
  const [pinTemp, setPinTemp] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedPin, setSelectedPin] = useState<MapReporte | null>(null);

  const [viewState, setViewState] = useState({
    longitude: -75.015,
    latitude: -9.19,
    zoom: 4.5,
  });

  useEffect(() => {
    if (externalGeoData) {
      setGeoData(externalGeoData);
      return;
    }
    fetch("/peru-distritos.geojson")
      .then((res) => res.json())
      .then((data) => setGeoData(data))
      .catch((err) => console.error("Error cargando GeoJSON:", err));
  }, [externalGeoData]);

  useEffect(() => {
    if (externalReportes) {
      const validados = externalReportes.filter(
        (r) => r.estado === "Validado" && r.latitud != null && r.longitud != null
      );
      setReportes(validados);
      return;
    }
    fetch(`/api/reportes?t=${Date.now()}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const validados = data.filter(
            (r: MapReporte) =>
              r.estado === "Validado" && r.latitud != null && r.longitud != null
          );
          setReportes(validados);
        }
      })
      .catch((err) => console.error("Error cargando reportes:", err));
  }, [externalReportes]);

  // Volar suavemente hacia el distrito, provincia, región o ciudad buscada
  useEffect(() => {
    if (!buscarTarget) return;

    const map = mapRef.current;
    if (map && buscarTarget.bounds) {
      const maxZoom =
        buscarTarget.tipo === "region"
          ? 8
          : buscarTarget.tipo === "provincia"
          ? 10.5
          : 12.5;
      map.fitBounds(buscarTarget.bounds, {
        padding: 48,
        duration: 900,
        maxZoom,
      });
    } else if (map) {
      map.flyTo({
        center: [buscarTarget.lng, buscarTarget.lat],
        zoom: buscarTarget.zoom ?? 11.5,
        duration: 900,
      });
    } else {
      setViewState((prev) => ({
        ...prev,
        longitude: buscarTarget.lng,
        latitude: buscarTarget.lat,
        zoom: buscarTarget.zoom ?? 11,
      }));
    }
  }, [buscarTarget]);

  // Subconjunto GeoJSON para resaltar en el mapa la región/provincia/distrito buscado
  const highlightedGeoData: GeoJsonCollection | null = useMemo(() => {
    if (!geoData || !buscarTarget?.matchDep) return null;
    const matched = geoData.features.filter((f) => {
      const p = f.properties;
      if (!p) return false;
      if (p.NOMBDEP !== buscarTarget.matchDep) return false;
      if (buscarTarget.matchProv && p.NOMBPROV !== buscarTarget.matchProv) return false;
      if (buscarTarget.matchDist && p.NOMBDIST !== buscarTarget.matchDist) return false;
      return true;
    });
    if (!matched.length) return null;
    return { type: "FeatureCollection", features: matched };
  }, [geoData, buscarTarget]);

  const handleResetView = () => {
    onClearTarget?.();
    setPinTemp(null);
    setSelectedPin(null);
    mapRef.current?.flyTo({
      center: [-75.015, -9.19],
      zoom: 4.5,
      duration: 800,
    });
  };

  const handleMapClick = (e: { lngLat: { lng: number; lat: number } }) => {
    setSelectedPin(null);
    const { lng, lat } = e.lngLat;
    setPinTemp({ lat, lng });

    const matched = geoData?.features
      ? findDistrictAtPoint(lng, lat, geoData.features)
      : null;

    const reportesCercanos = reportes.filter((r) => {
      const rLat = Number(r.latitud);
      const rLng = Number(r.longitud);
      if (Number.isNaN(rLat) || Number.isNaN(rLng)) return false;
      return distanceKm(lat, lng, rLat, rLng) <= 50;
    }).length;

    const nivel =
      reportesCercanos >= 3
        ? "rojo"
        : reportesCercanos >= 1
        ? "naranja"
        : "verde";

    const motivo =
      reportesCercanos >= 3
        ? `${reportesCercanos} reportes ciudadanos validados en un radio de 50 km.`
        : reportesCercanos >= 1
        ? `${reportesCercanos} reporte(s) ciudadano(s) validado(s) cercano(s).`
        : "Sin reportes ciudadanos validados registrados en esta zona.";

    if (matched?.properties) {
      const areaHa = Number(matched.properties.AREA_MINAM);
      onSelectDistrict({
        nombre: formatTitleCase(matched.properties.NOMBDIST) || "Distrito",
        provincia: formatTitleCase(matched.properties.NOMBPROV) || "Provincia",
        region: formatTitleCase(matched.properties.NOMBDEP) || "Perú",
        ubigeo: matched.properties.IDDIST,
        areaKm2: !Number.isNaN(areaHa) && areaHa > 0 ? areaHa / 100 : undefined,
        nivel,
        motivo,
        lat,
        lng,
        reportesCercanos,
      });
    } else {
      onSelectDistrict({
        nombre: "Punto Seleccionado",
        provincia: "Fuera de límite distrital",
        region: `Lat ${lat.toFixed(2)}, Lng ${lng.toFixed(2)}`,
        nivel,
        motivo,
        lat,
        lng,
        reportesCercanos,
      });
    }
  };

  return (
    <div className="w-full h-full min-h-[400px] rounded-2xl overflow-hidden relative">
      <Map
        ref={mapRef}
        {...viewState}
        onMove={(evt) => setViewState(evt.viewState)}
        onClick={handleMapClick}
        mapStyle={MAP_STYLE}
        style={{ width: "100%", height: "100%" }}
        cursor="crosshair"
      >
        {geoData && (
          <Source id="distritos" type="geojson" data={geoData}>
            <Layer
              id="distritos-borde"
              type="line"
              paint={{
                "line-color": "#9ca3af",
                "line-width": 0.8,
                "line-opacity": 0.5,
              }}
            />
          </Source>
        )}

        {/* Resaltado de la región / provincia / distrito encontrado en el buscador */}
        {highlightedGeoData && (
          <Source id="zona-buscada" type="geojson" data={highlightedGeoData}>
            <Layer
              id="zona-buscada-relleno"
              type="fill"
              paint={{
                "fill-color": "#111111",
                "fill-opacity": 0.12,
              }}
            />
            <Layer
              id="zona-buscada-borde"
              type="line"
              paint={{
                "line-color": "#111111",
                "line-width": 2,
                "line-opacity": 0.85,
              }}
            />
          </Source>
        )}

        {reportes.map((reporte) => (
          <Marker
            key={reporte.id}
            longitude={Number(reporte.longitud)}
            latitude={Number(reporte.latitud)}
            anchor="bottom"
          >
            <button
              type="button"
              onClick={(evt) => {
                evt.stopPropagation();
                setSelectedPin(reporte);
              }}
              title={`${reporte.tipo} — ${reporte.ubicacion}`}
              className="relative inline-flex items-center justify-center text-[#EF4444] drop-shadow-md cursor-pointer hover:scale-125 transition-transform focus:outline-none"
            >
              <span className="absolute top-[7px] w-4 h-4 rounded-full bg-white pointer-events-none" />
              <i className="fi fi-ss-map-marker-check relative text-[32px] leading-none" />
            </button>
          </Marker>
        ))}

        {/* Pin central del lugar buscado */}
        {buscarTarget && (
          <Marker
            longitude={buscarTarget.lng}
            latitude={buscarTarget.lat}
            anchor="bottom"
          >
            <div className="text-[#111111] drop-shadow-md pointer-events-none">
              <MapPin fill="currentColor" size={32} />
            </div>
          </Marker>
        )}

        {pinTemp && (
          <Marker longitude={pinTemp.lng} latitude={pinTemp.lat} anchor="bottom">
            <div className="text-[#2563EB] drop-shadow-md animate-bounce pointer-events-none">
              <MapPin fill="currentColor" size={32} />
            </div>
          </Marker>
        )}
      </Map>

      {/* Etiqueta de zona enfocada + botón para volver a vista nacional */}
      {buscarTarget?.label && (
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-md border border-black/10">
          <LocateFixed className="w-3.5 h-3.5 text-black shrink-0" />
          <span className="text-xs font-bold text-black max-w-[200px] truncate">
            {buscarTarget.label}
          </span>
          <button
            type="button"
            onClick={handleResetView}
            title="Volver a vista de todo el Perú"
            className="text-gray-400 hover:text-black cursor-pointer ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tarjeta flotante al hacer clic en un pin de reporte validado */}
      {selectedPin && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-80 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl border border-black/10 z-20">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-50 text-[#EF4444] border border-red-200 mb-1">
                REP-{selectedPin.id} • {selectedPin.gravedad || "Validado"}
              </span>
              <h4 className="font-bold text-sm text-black">{selectedPin.tipo}</h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPin(null)}
              className="p-1 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              aria-label="Cerrar detalle del reporte"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-gray-600 mb-2 line-clamp-3">
            {selectedPin.descripcion}
          </p>
          <p className="text-[11px] text-gray-500 flex items-center gap-1 mb-3">
            <MapPin className="w-3 h-3 shrink-0" />
            {selectedPin.ubicacion} • {formatDatePE(selectedPin.created_at)}
          </p>
          <Link
            href="/reportes"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-black hover:underline"
          >
            Ver en Bandeja de Reportes <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      )}
    </div>
  );
}
