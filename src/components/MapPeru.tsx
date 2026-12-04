"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Map, { Marker, Source, Layer, MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapPin, X, ExternalLink, LocateFixed, Eye, EyeOff } from "lucide-react";
import { setWorkerUrl } from "maplibre-gl";
import {
  BBox,
  distanceKm,
  findDistrictAtPoint,
  formatDatePE,
  formatTitleCase,
  GeoJsonFeature,
  RiskLevel,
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

export type RegionRiskInfo = {
  dep: string;
  score: number;
  nivel: RiskLevel;
  motivo: string;
};

type GeoJsonCollection = {
  type: "FeatureCollection";
  features: GeoJsonFeature[];
};

const LEVEL_RANK: Record<RiskLevel, number> = {
  verde: 0,
  amarillo: 1,
  naranja: 2,
  rojo: 3,
};

function scoreToLevel(score: number): RiskLevel {
  if (score >= 75) return "rojo";
  if (score >= 50) return "naranja";
  if (score >= 25) return "amarillo";
  return "verde";
}

function maxLevel(a: RiskLevel, b: RiskLevel): RiskLevel {
  return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
}

export default function MapPeru({
  onSelectDistrict,
  buscarTarget,
  onClearTarget,
  geoData: externalGeoData,
  reportes: externalReportes,
  regionRisks,
}: {
  onSelectDistrict: (distrito: SelectedDistrict) => void;
  buscarTarget: MapSearchTarget | null;
  onClearTarget?: () => void;
  geoData?: GeoJsonCollection | null;
  reportes?: MapReporte[];
  regionRisks?: RegionRiskInfo[];
}) {
  const mapRef = useRef<MapRef>(null);
  const [geoData, setGeoData] = useState<GeoJsonCollection | null>(externalGeoData || null);
  const [reportes, setReportes] = useState<MapReporte[]>(externalReportes || []);
  const [pinTemp, setPinTemp] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedPin, setSelectedPin] = useState<MapReporte | null>(null);
  const [mostrarSemaforo, setMostrarSemaforo] = useState(true);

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

  // Enriquecer cada distrito del GeoJSON con su nivel real de semáforo (clima en vivo + reportes validados)
  const enrichedGeoData: GeoJsonCollection | null = useMemo(() => {
    if (!geoData?.features?.length) return null;

    const depRiskMap: Record<string, RegionRiskInfo> = {};
    for (const r of regionRisks || []) {
      depRiskMap[r.dep.toUpperCase()] = r;
    }

    // Ubicar reportes validados en su distrito y departamento exacto
    const districtReports: Record<string, { count: number; hasHigh: boolean }> = {};
    const depReports: Record<string, number> = {};

    for (const rep of reportes) {
      const lat = Number(rep.latitud);
      const lng = Number(rep.longitud);
      if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

      const matched = findDistrictAtPoint(lng, lat, geoData.features);
      if (!matched?.properties) continue;

      const distKey =
        matched.properties.IDDIST ||
        `${matched.properties.NOMBDEP}-${matched.properties.NOMBDIST}`;
      const depKey = (matched.properties.NOMBDEP || "").toUpperCase();
      const isHigh = (rep.gravedad || "").toLowerCase().includes("alta");

      const prevDist = districtReports[distKey] || { count: 0, hasHigh: false };
      districtReports[distKey] = {
        count: prevDist.count + 1,
        hasHigh: prevDist.hasHigh || isHigh,
      };

      if (depKey) {
        depReports[depKey] = (depReports[depKey] || 0) + 1;
      }
    }

    const enrichedFeatures: GeoJsonFeature[] = geoData.features.map((f) => {
      if (!f.properties) return f;
      const depKey = (f.properties.NOMBDEP || "").toUpperCase();
      const distKey = f.properties.IDDIST || `${f.properties.NOMBDEP}-${f.properties.NOMBDIST}`;

      const regionInfo = depRiskMap[depKey];
      const repInDep = depReports[depKey] || 0;
      const repInDist = districtReports[distKey];

      const baseScore = (regionInfo?.score ?? 10) + repInDep * 8;
      let nivel: RiskLevel = scoreToLevel(Math.min(100, baseScore));
      let motivo =
        regionInfo?.motivo || "Condiciones normales · sin alertas meteorológicas activas.";

      if (repInDist && repInDist.count > 0) {
        const distNivel: RiskLevel =
          repInDist.count >= 2 || repInDist.hasHigh ? "rojo" : "naranja";
        nivel = maxLevel(nivel, distNivel);
        motivo = `${repInDist.count} reporte(s) ciudadano(s) validado(s) en este distrito${
          regionInfo ? ` · ${regionInfo.motivo}` : ""
        }`;
      } else if (repInDep > 0) {
        motivo = `${motivo} · ${repInDep} reporte(s) validado(s) en la región`;
      }

      return {
        ...f,
        properties: {
          ...f.properties,
          siren_nivel: nivel,
          siren_motivo: motivo,
        },
      };
    });

    return {
      type: "FeatureCollection",
      features: enrichedFeatures,
    };
  }, [geoData, reportes, regionRisks]);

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

    const sourceFeatures = enrichedGeoData?.features || geoData?.features;
    const matched = sourceFeatures ? findDistrictAtPoint(lng, lat, sourceFeatures) : null;

    const reportesCercanos = reportes.filter((r) => {
      const rLat = Number(r.latitud);
      const rLng = Number(r.longitud);
      if (Number.isNaN(rLat) || Number.isNaN(rLng)) return false;
      return distanceKm(lat, lng, rLat, rLng) <= 50;
    }).length;

    if (matched?.properties) {
      const areaHa = Number(matched.properties.AREA_MINAM);
      const nivel =
        typeof matched.properties.siren_nivel === "string"
          ? matched.properties.siren_nivel
          : "verde";
      const motivo =
        typeof matched.properties.siren_motivo === "string"
          ? matched.properties.siren_motivo
          : "Sin reportes ciudadanos validados registrados en esta zona.";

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
        nivel: reportesCercanos >= 1 ? "naranja" : "verde",
        motivo:
          reportesCercanos >= 1
            ? `${reportesCercanos} reporte(s) ciudadano(s) validado(s) cercano(s).`
            : "Sin reportes ciudadanos validados registrados en esta zona.",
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
        {enrichedGeoData && (
          <Source id="distritos" type="geojson" data={enrichedGeoData}>
            {/* Capa de Semáforo Nacional (colores translúcidos por nivel de riesgo real) */}
            {mostrarSemaforo && (
              <Layer
                id="distritos-semaforo"
                type="fill"
                paint={{
                  "fill-color": [
                    "match",
                    ["get", "siren_nivel"],
                    "rojo",
                    "#EF4444",
                    "naranja",
                    "#F97316",
                    "amarillo",
                    "#F59E0B",
                    "verde",
                    "#10B981",
                    "transparent",
                  ],
                  "fill-opacity": [
                    "match",
                    ["get", "siren_nivel"],
                    "rojo",
                    0.42,
                    "naranja",
                    0.32,
                    "amarillo",
                    0.24,
                    "verde",
                    0.11,
                    0,
                  ],
                }}
              />
            )}

            <Layer
              id="distritos-borde"
              type="line"
              paint={{
                "line-color": "#9ca3af",
                "line-width": 0.7,
                "line-opacity": 0.45,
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
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm border border-black/5">
          <LocateFixed className="w-3.5 h-3.5 text-black shrink-0" strokeWidth={1.7} />
          <span className="text-xs font-medium text-black max-w-[200px] truncate">
            {buscarTarget.label}
          </span>
          <button
            type="button"
            onClick={handleResetView}
            title="Volver a vista de todo el Perú"
            className="text-gray-400 hover:text-black cursor-pointer ml-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Leyenda minimalista del Semáforo Nacional + interruptor */}
      {!selectedPin && (
        <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2 bg-white/92 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-sm border border-black/5">
          <div className="flex items-center gap-3 text-[11px] font-medium text-[#1C1C1E]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" /> Bajo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" /> Moderado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F97316]" /> Alto
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#EF4444]" /> Muy Alto
            </span>
          </div>

          <span className="w-px h-3.5 bg-black/10 hidden sm:inline-block" />

          <button
            type="button"
            onClick={() => setMostrarSemaforo((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-600 hover:text-black bg-[#F5F5F7] hover:bg-[#EBEBEF] px-2.5 py-1 rounded-full transition cursor-pointer"
          >
            {mostrarSemaforo ? (
              <>
                <EyeOff className="w-3 h-3" strokeWidth={1.7} /> Ocultar
              </>
            ) : (
              <>
                <Eye className="w-3 h-3" strokeWidth={1.7} /> Mostrar
              </>
            )}
          </button>
        </div>
      )}

      {/* Tarjeta flotante al hacer clic en un pin de reporte validado */}
      {selectedPin && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-80 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl border border-black/10 z-20">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <span className="inline-block text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-[#1C1C1E] mb-1">
                REP-{selectedPin.id} · {selectedPin.gravedad || "Validado"}
              </span>
              <h4 className="font-semibold text-sm text-black">{selectedPin.tipo}</h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPin(null)}
              className="w-7 h-7 rounded-full bg-[#F5F5F7] hover:bg-gray-200 flex items-center justify-center text-gray-600 cursor-pointer"
              aria-label="Cerrar detalle del reporte"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-gray-600 mb-2 line-clamp-3">
            {selectedPin.descripcion}
          </p>
          <p className="text-[11px] text-gray-500 flex items-center gap-1 mb-3">
            <MapPin className="w-3 h-3 shrink-0" strokeWidth={1.6} />
            {selectedPin.ubicacion} · {formatDatePE(selectedPin.created_at)}
          </p>
          <Link
            href="/reportes"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-black hover:underline"
          >
            Ver en Bandeja de Reportes <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      )}
    </div>
  );
}
