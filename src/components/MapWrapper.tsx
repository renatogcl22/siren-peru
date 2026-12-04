"use client";

import dynamic from "next/dynamic";
import type { SelectedDistrict } from "./DistrictModal";
import type { MapReporte, MapSearchTarget, RegionRiskInfo } from "./MapPeru";
import type { GeoJsonFeature } from "@/lib/geoUtils";

const MapPeru = dynamic(() => import("./MapPeru"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center text-magic-muted">
      Cargando mapa...
    </div>
  ),
});

export default function MapWrapper({
  onSelectDistrict,
  buscarTarget,
  onClearTarget,
  geoData,
  reportes,
  regionRisks,
}: {
  onSelectDistrict: (distrito: SelectedDistrict) => void;
  buscarTarget: MapSearchTarget | null;
  onClearTarget?: () => void;
  geoData?: { type: "FeatureCollection"; features: GeoJsonFeature[] } | null;
  reportes?: MapReporte[];
  regionRisks?: RegionRiskInfo[];
}) {
  return (
    <MapPeru
      onSelectDistrict={onSelectDistrict}
      buscarTarget={buscarTarget}
      onClearTarget={onClearTarget}
      geoData={geoData}
      reportes={reportes}
      regionRisks={regionRisks}
    />
  );
}
