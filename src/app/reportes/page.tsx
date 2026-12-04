"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  XCircle,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { formatDatePE } from "@/lib/geoUtils";
import PageHeader from "@/components/PageHeader";
import IncidentIcon from "@/components/IncidentIcon";

type Reporte = {
  id: number;
  tipo: string;
  ubicacion: string;
  descripcion: string;
  gravedad: string;
  estado: string;
  latitud?: number | string | null;
  longitud?: number | string | null;
  created_at: string;
};

const FILTROS = ["Todos", "En validación", "Validado", "Rechazado"] as const;

export default function ReportesPage() {
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<string>("Todos");
  const [busqueda, setBusqueda] = useState("");
  const [actualizandoId, setActualizandoId] = useState<number | null>(null);

  const cargarReportes = async () => {
    setCargando(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/reportes?t=${Date.now()}`);
      if (!res.ok) throw new Error("No se pudieron cargar los reportes");
      const data = await res.json();
      setReportes(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Error al conectar con Neon. Intenta recargar.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarReportes();
  }, []);

  const cambiarEstado = async (id: number, nuevoEstado: string) => {
    setActualizandoId(id);
    setErrorMsg("");
    try {
      const res = await fetch("/api/reportes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, estado: nuevoEstado }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || "No se pudo actualizar el estado del reporte.");
      } else {
        setReportes((prev) =>
          prev.map((r) => (r.id === id ? { ...r, estado: nuevoEstado } : r))
        );
      }
    } catch {
      setErrorMsg("Error de conexión al actualizar el reporte.");
    } finally {
      setActualizandoId(null);
    }
  };

  const conteos = useMemo(() => {
    return {
      Todos: reportes.length,
      "En validación": reportes.filter((r) => r.estado === "En validación").length,
      Validado: reportes.filter((r) => r.estado === "Validado").length,
      Rechazado: reportes.filter((r) => r.estado === "Rechazado").length,
    } as Record<string, number>;
  }, [reportes]);

  const reportesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return reportes.filter((r) => {
      const matchEstado = filtroEstado === "Todos" || r.estado === filtroEstado;
      if (!matchEstado) return false;
      if (!q) return true;
      return (
        `rep-${r.id}`.includes(q) ||
        String(r.id).includes(q) ||
        (r.ubicacion || "").toLowerCase().includes(q) ||
        (r.tipo || "").toLowerCase().includes(q) ||
        (r.descripcion || "").toLowerCase().includes(q)
      );
    });
  }, [reportes, filtroEstado, busqueda]);

  const getEstadoIcon = (estado: string) => {
    if (estado === "Validado")
      return <CheckCircle2 className="w-3.5 h-3.5 text-[#1C1C1E]" strokeWidth={1.7} />;
    if (estado === "En validación")
      return <Clock className="w-3.5 h-3.5 text-[#1C1C1E]" strokeWidth={1.7} />;
    if (estado === "Rechazado")
      return <XCircle className="w-3.5 h-3.5 text-[#1C1C1E]" strokeWidth={1.7} />;
    return <AlertCircle className="w-3.5 h-3.5 text-[#1C1C1E]" strokeWidth={1.7} />;
  };

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader
        title="Reportes"
        subtitle="Bandeja de incidencias ciudadanas en tiempo real"
        reportesPendientes={reportes.filter((r) => r.estado === "En validación")}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cargarReportes}
              className="bg-white text-magic-text px-4 py-2 rounded-full text-xs font-medium flex items-center gap-1.5 hover:bg-gray-50 transition cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${cargando ? "animate-spin" : ""}`}
                strokeWidth={1.7}
              />{" "}
              Actualizar
            </button>
            <Link
              href="/reportar"
              className="bg-[#111111] text-white px-4 py-2 rounded-full text-xs font-medium flex items-center gap-1.5 hover:bg-black transition"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.8} /> Nuevo Reporte
            </Link>
          </div>
        }
      />

      <main className="px-6 md:px-8 pb-8 space-y-4">
        {errorMsg && (
          <div className="bg-red-50 text-[#EF4444] text-sm font-medium px-4 py-3 rounded-2xl">
            {errorMsg}
          </div>
        )}

        {/* Barra de filtros y buscador directa sobre el fondo (sin doble contenedor) */}
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-1.5">
            {FILTROS.map((f) => {
              const activo = filtroEstado === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFiltroEstado(f)}
                  className={`px-3.5 py-2 rounded-full text-[13px] tracking-[-0.01em] transition flex items-center gap-2 cursor-pointer ${
                    activo
                      ? "bg-[#111111]/90 text-white font-medium"
                      : "bg-[#787880]/[0.12] hover:bg-[#787880]/[0.20] text-[#1C1C1E] font-normal"
                  }`}
                >
                  <span>{f}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                      activo ? "bg-white/20 text-white" : "bg-white/80 text-gray-600"
                    }`}
                  >
                    {conteos[f] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 bg-white rounded-full px-4 py-2 w-full sm:w-auto">
            <Search className="w-4 h-4 text-magic-muted shrink-0" strokeWidth={1.6} />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por zona, tipo o ID..."
              className="bg-transparent outline-none text-[13px] w-full sm:w-52 placeholder:text-magic-muted"
            />
            {busqueda && (
              <button
                type="button"
                onClick={() => setBusqueda("")}
                className="text-xs text-gray-400 hover:text-black cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Lista de tarjetas individuales planas (estilo Notificaciones, sin doble contenedor) */}
        <div className="space-y-3">
          {cargando ? (
            <div className="bg-white rounded-[1.5rem] p-10 text-center text-sm text-magic-muted">
              Cargando reportes desde Neon...
            </div>
          ) : reportesFiltrados.length === 0 ? (
            <div className="bg-white rounded-[1.5rem] p-10 text-center text-sm text-magic-muted">
              {reportes.length === 0
                ? "No hay reportes ciudadanos registrados aún."
                : "No hay reportes que coincidan con el filtro o búsqueda."}
            </div>
          ) : (
            reportesFiltrados.map((reporte) => {
              const esGrave = (reporte.gravedad || "").toLowerCase().includes("alta");
              const tieneGPS = reporte.latitud != null && reporte.longitud != null;
              const cargandoItem = actualizandoId === reporte.id;

              return (
                <div
                  key={reporte.id}
                  className="bg-white hover:bg-white/85 rounded-[1.5rem] p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition"
                >
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    {/* Ícono circular neutro */}
                    <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
                      <IncidentIcon
                        tipo={reporte.tipo}
                        className="w-[18px] h-[18px] text-[#1C1C1E]"
                      />
                    </div>

                    {/* Contenido principal */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-medium text-magic-muted">
                          REP-{reporte.id} · {formatDatePE(reporte.created_at)}
                        </span>
                        {esGrave && (
                          <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-[#1C1C1E]">
                            Grave
                          </span>
                        )}
                        {tieneGPS && (
                          <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-gray-600">
                            GPS en mapa
                          </span>
                        )}
                      </div>

                      <p className="text-[15px] font-semibold text-black mt-0.5">
                        {reporte.tipo}
                      </p>

                      <p className="text-[12.5px] text-gray-600 flex items-start gap-1.5 mt-1">
                        <MapPin
                          className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5"
                          strokeWidth={1.6}
                        />
                        <span>
                          <span className="font-medium text-[#1C1C1E]">{reporte.ubicacion}</span>
                          {" — "}
                          {reporte.descripcion}
                        </span>
                      </p>

                      {reporte.estado === "En validación" && (
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-500 mt-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.6} />
                          Contrastar con lluvia real antes de validar
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Estado y acciones minimalistas */}
                  <div className="flex items-center justify-end gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 bg-[#F5F5F7] px-3.5 py-2 rounded-full">
                      {getEstadoIcon(reporte.estado)}
                      <span className="text-xs font-medium text-[#1C1C1E]">{reporte.estado}</span>
                    </div>

                    {reporte.estado !== "Validado" && (
                      <button
                        type="button"
                        disabled={cargandoItem}
                        onClick={() => cambiarEstado(reporte.id, "Validado")}
                        className="w-9 h-9 rounded-full bg-[#F5F5F7] text-[#1C1C1E] hover:bg-emerald-50 hover:text-[#059669] flex items-center justify-center transition disabled:opacity-50 cursor-pointer"
                        title="Validar reporte"
                      >
                        <CheckCircle2 className="w-4 h-4" strokeWidth={1.7} />
                      </button>
                    )}

                    {reporte.estado !== "Rechazado" && (
                      <button
                        type="button"
                        disabled={cargandoItem}
                        onClick={() => cambiarEstado(reporte.id, "Rechazado")}
                        className="w-9 h-9 rounded-full bg-[#F5F5F7] text-[#1C1C1E] hover:bg-red-50 hover:text-[#EF4444] flex items-center justify-center transition disabled:opacity-50 cursor-pointer"
                        title="Rechazar reporte"
                      >
                        <XCircle className="w-4 h-4" strokeWidth={1.7} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
