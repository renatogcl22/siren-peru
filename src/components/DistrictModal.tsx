"use client";

import Link from "next/link";
import { getRiskStyles } from "@/lib/geoUtils";
import { MapPin, ShieldAlert, FileWarning } from "lucide-react";

export type SelectedDistrict = {
  nombre: string;
  provincia: string;
  region: string;
  nivel: string;
  motivo: string;
  lat: number;
  lng: number;
  reportesCercanos: number;
  areaKm2?: number;
  ubigeo?: string;
};

export default function DistrictModal({
  distrito,
  onClose,
}: {
  distrito: SelectedDistrict | null;
  onClose: () => void;
}) {
  if (!distrito) return null;

  const styles = getRiskStyles(distrito.nivel);
  const zonaLabel = `${distrito.nombre}, ${distrito.region}`;
  const reportHref = `/reportar?lat=${distrito.lat.toFixed(5)}&lng=${distrito.lng.toFixed(5)}&zona=${encodeURIComponent(zonaLabel)}`;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg p-8 rounded-3xl relative shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Cerrar ficha"
          className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-magic-text transition cursor-pointer"
        >
          ✕
        </button>

        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-magic-muted mb-1">
            <MapPin className="w-3.5 h-3.5" />
            {distrito.ubigeo ? `UBIGEO ${distrito.ubigeo}` : "Ubicación en mapa"} • {distrito.lat.toFixed(3)}, {distrito.lng.toFixed(3)}
          </div>
          <h2 className="text-3xl font-bold tracking-tight">{distrito.nombre}</h2>
          <p className="text-sm text-magic-muted mt-1">
            {distrito.provincia}, {distrito.region}
          </p>
        </div>

        <div className="bg-gray-50 rounded-2xl p-5 mb-5">
          <p className="text-xs font-bold text-magic-muted uppercase tracking-wider mb-2">
            Nivel de Riesgo Evaluado
          </p>
          <div className="flex items-center gap-2.5">
            <span className={`w-3 h-3 rounded-full ${styles.dot}`} />
            <p className={`text-2xl font-bold ${styles.text}`}>
              {distrito.nivel.toUpperCase()} ({styles.label})
            </p>
          </div>
          <p className="text-sm mt-2 font-medium text-gray-700">{distrito.motivo}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-7">
          <div className="bg-gray-50 rounded-2xl p-5">
            <p className="text-xs text-magic-muted mb-1">Reportes Validados (50 km)</p>
            <p className="text-xl font-bold flex items-center gap-2">
              <FileWarning className="w-5 h-5 text-magic-orange" />
              {distrito.reportesCercanos}
            </p>
          </div>
          <div className="bg-gray-50 rounded-2xl p-5">
            <p className="text-xs text-magic-muted mb-1">Área Distrital</p>
            <p className="text-xl font-bold">
              {distrito.areaKm2 ? `${distrito.areaKm2.toFixed(1)} km²` : "—"}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <Link
            href={`/protocolos?nivel=${encodeURIComponent(distrito.nivel)}`}
            onClick={onClose}
            className="flex-1 bg-magic-text text-white py-3.5 rounded-xl font-bold hover:bg-black transition text-center flex items-center justify-center gap-2"
          >
            <ShieldAlert className="w-4 h-4" />
            Ver Protocolo
          </Link>

          <Link
            href={reportHref}
            onClick={onClose}
            className="flex-1 bg-gray-100 text-magic-text py-3.5 rounded-xl font-bold hover:bg-gray-200 transition text-center flex items-center justify-center"
          >
            Reportar Aquí
          </Link>
        </div>
      </div>
    </div>
  );
}
