"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Search,
  ChevronRight,
  Map,
  MapPin,
  Globe,
  CheckCircle2,
  Thermometer,
  CloudRain,
  MapPinCheck,
  FileClock,
} from "lucide-react";
import TopZonas, { ZonaCriticaItem } from "@/components/TopZonas";
import ChartsSection, { CiudadLluvia, NoaaSeriesItem } from "@/components/ChartsSection";
import MapWrapper from "@/components/MapWrapper";
import DistrictModal, { SelectedDistrict } from "@/components/DistrictModal";
import type { MapReporte, MapSearchTarget, RegionRiskInfo } from "@/components/MapPeru";
import PageHeader from "@/components/PageHeader";
import IncidentIcon from "@/components/IncidentIcon";
import {
  buildTerritorialSearchIndex,
  distanceKm,
  formatDatePE,
  GeoJsonFeature,
  getRiskStyles,
  normalizeRiskLevel,
  searchTerritorialIndex,
  TerritorialEntry,
} from "@/lib/geoUtils";

type ClimaResponse = {
  actualizadoEn: string;
  fuenteNoaa: "en_vivo" | "respaldo";
  fuenteLluvia: "en_vivo" | "respaldo";
  ultimoPeriodoNoaa: string;
  icenActual: number;
  oniActual: number;
  enso: {
    estado: string;
    nivel: "rojo" | "naranja" | "amarillo" | "verde";
    descripcion: string;
  };
  serieNoaa: NoaaSeriesItem[];
  ciudades: (CiudadLluvia & {
    lat: number;
    lng: number;
    scoreBase: number;
    color: "rojo" | "naranja" | "amarillo" | "verde";
    motivo: string;
  })[];
  lluvia24hMax: { mm: number; ciudad: string };
};

export default function Dashboard() {
  const [distritoSeleccionado, setDistritoSeleccionado] = useState<SelectedDistrict | null>(null);
  const [buscarTarget, setBuscarTarget] = useState<MapSearchTarget | null>(null);

  const [busqueda, setBusqueda] = useState("");
  const [sugerenciasAbiertas, setSugerenciasAbiertas] = useState(false);
  const [indiceSugerencia, setIndiceSugerencia] = useState(0);
  const buscadorRef = useRef<HTMLDivElement>(null);
  const [filtroActivo, setFiltroActivo] = useState("todos");
  const [geoCollection, setGeoCollection] = useState<{
    type: "FeatureCollection";
    features: GeoJsonFeature[];
  } | null>(null);

  const [reportes, setReportes] = useState<MapReporte[]>([]);
  const [clima, setClima] = useState<ClimaResponse | null>(null);
  const [cargandoClima, setCargandoClima] = useState(true);

  useEffect(() => {
    fetch("/peru-distritos.geojson")
      .then((res) => res.json())
      .then((data) => setGeoCollection(data))
      .catch((err) => console.error("GeoJSON error:", err));

    fetch(`/api/reportes?t=${Date.now()}`)
      .then((res) => res.json())
      .then((data) => setReportes(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Reportes error:", err));

    fetch("/api/clima")
      .then((res) => res.json())
      .then(async (data: ClimaResponse) => {
        setClima(data);

        // Si el servidor en Render cayó a respaldo por rate-limit de IP compartida,
        // consultamos Open-Meteo directo desde el navegador del usuario (CORS libre).
        if (data?.fuenteLluvia === "respaldo" && Array.isArray(data.ciudades) && data.ciudades.length > 0) {
          try {
            const lats = data.ciudades.map((c) => c.lat).join(",");
            const lngs = data.ciudades.map((c) => c.lng).join(",");
            const omRes = await fetch(
              `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&daily=precipitation_sum&past_days=6&forecast_days=1&timezone=America/Lima`
            );
            if (!omRes.ok) return;
            const omJson = await omRes.json();
            const list = Array.isArray(omJson) ? omJson : [omJson];
            const diasEs = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
            const umbrales: Record<string, number> = {
              Tumbes: 45,
              Piura: 45,
              Chiclayo: 35,
              Trujillo: 30,
              Chimbote: 30,
              Lima: 20,
            };

            const ciudadesActualizadas = data.ciudades.map((c, idx) => {
              const entry = list[idx];
              const times: string[] = entry?.daily?.time || [];
              const sums: number[] = entry?.daily?.precipitation_sum || [];
              if (!times.length) return c;

              const dias = times.map((fechaStr, i) => {
                const d = new Date(`${fechaStr}T12:00:00`);
                return {
                  fecha: fechaStr,
                  dia: diasEs[d.getDay()] || fechaStr.slice(5),
                  mm: Number((sums[i] ?? 0).toFixed(1)),
                };
              });

              const lluvia24h = dias[dias.length - 1]?.mm ?? 0;
              const lluvia7d = Number(dias.reduce((a, b) => a + b.mm, 0).toFixed(1));
              const umbral = umbrales[c.nombre] ?? 35;
              const scoreBase = Math.min(
                100,
                Math.round(
                  Math.min(45, (lluvia24h / umbral) * 45) +
                    Math.min(35, (lluvia7d / (umbral * 3)) * 35) +
                    (data.icenActual > 0 ? Math.min(20, data.icenActual * 10) : 0)
                )
              );
              const color: "rojo" | "naranja" | "amarillo" | "verde" =
                scoreBase >= 75
                  ? "rojo"
                  : scoreBase >= 50
                  ? "naranja"
                  : scoreBase >= 25
                  ? "amarillo"
                  : "verde";
              const motivo =
                lluvia24h >= umbral
                  ? `Lluvia intensa hoy (${lluvia24h} mm) · 7d: ${lluvia7d} mm`
                  : lluvia7d >= umbral * 2
                  ? `Suelos saturados (${lluvia7d} mm en 7 días)`
                  : lluvia7d < 2
                  ? `Sin lluvias significativas (${lluvia7d} mm en 7 días)`
                  : `Acumulado 7d: ${lluvia7d} mm (${lluvia24h} mm hoy)`;

              return { ...c, dias, lluvia24h, lluvia7d, scoreBase, color, motivo };
            });

            const masLluviosa = [...ciudadesActualizadas].sort(
              (a, b) => b.lluvia24h - a.lluvia24h
            )[0];

            setClima((prev) =>
              prev
                ? {
                    ...prev,
                    fuenteLluvia: "en_vivo",
                    ciudades: ciudadesActualizadas,
                    lluvia24hMax: {
                      mm: masLluviosa?.lluvia24h ?? prev.lluvia24hMax.mm,
                      ciudad: masLluviosa?.nombre ?? prev.lluvia24hMax.ciudad,
                    },
                  }
                : prev
            );
          } catch {
            // Mantiene el respaldo diferenciado por ciudad
          }
        }
      })
      .catch((err) => console.error("Clima error:", err))
      .finally(() => setCargandoClima(false));
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (buscadorRef.current && !buscadorRef.current.contains(e.target as Node)) {
        setSugerenciasAbiertas(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const territorialIndex = useMemo(
    () => buildTerritorialSearchIndex(geoCollection?.features || []),
    [geoCollection]
  );

  const sugerencias = useMemo(
    () => searchTerritorialIndex(territorialIndex, busqueda, filtroActivo, 8),
    [territorialIndex, busqueda, filtroActivo]
  );

  useEffect(() => {
    setIndiceSugerencia(0);
  }, [busqueda, filtroActivo]);

  const reportesValidados = useMemo(
    () => reportes.filter((r) => r.estado === "Validado"),
    [reportes]
  );

  const reportesPendientes = useMemo(
    () => reportes.filter((r) => r.estado === "En validación"),
    [reportes]
  );

  // Combinar lluvia real de Open-Meteo + ICEN NOAA + reportes validados en Neon por cercanía
  const zonasCriticas: ZonaCriticaItem[] = useMemo(() => {
    if (!clima?.ciudades) return [];
    return clima.ciudades
      .map((ciudad) => {
        const reportesCerca = reportesValidados.filter((r) => {
          if (r.latitud != null && r.longitud != null) {
            return distanceKm(ciudad.lat, ciudad.lng, Number(r.latitud), Number(r.longitud)) <= 80;
          }
          return (r.ubicacion || "").toLowerCase().includes(ciudad.nombre.toLowerCase());
        }).length;

        const score = Math.min(100, ciudad.scoreBase + reportesCerca * 12);
        const color =
          score >= 75 ? "rojo" : score >= 50 ? "naranja" : score >= 25 ? "amarillo" : "verde";
        const motivo =
          reportesCerca > 0
            ? `${ciudad.motivo} • ${reportesCerca} reporte(s) validado(s)`
            : ciudad.motivo;

        return {
          id: ciudad.id,
          nombre: ciudad.nombre,
          score,
          color,
          motivo,
          lat: ciudad.lat,
          lng: ciudad.lng,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [clima, reportesValidados]);

  // Riesgo por departamento para pintar el Semáforo Nacional en el mapa
  const regionRisks: RegionRiskInfo[] = useMemo(() => {
    if (!clima?.ciudades) return [];
    const cityToDep: Record<string, string[]> = {
      Tumbes: ["TUMBES"],
      Piura: ["PIURA"],
      Chiclayo: ["LAMBAYEQUE"],
      Trujillo: ["LA LIBERTAD"],
      Chimbote: ["ANCASH"],
      Lima: ["LIMA", "CALLAO"],
    };

    const result: RegionRiskInfo[] = [];
    for (const ciudad of clima.ciudades) {
      const deps = cityToDep[ciudad.nombre] || [];
      for (const dep of deps) {
        result.push({
          dep,
          score: ciudad.scoreBase,
          nivel: ciudad.color,
          motivo: ciudad.motivo,
        });
      }
    }
    return result;
  }, [clima]);

  // Nivel de alerta general coherente con datos reales (clima + reportes críticos)
  const alertaBanner = useMemo(() => {
    const nivelClima = clima?.enso?.nivel || "verde";
    const reportesGravesValidados = reportesValidados.filter((r) =>
      (r.gravedad || "").toLowerCase().includes("alta")
    ).length;

    const maxZonaScore = zonasCriticas[0]?.score ?? 0;

    let nivel: "rojo" | "naranja" | "amarillo" | "verde" = nivelClima;
    if (maxZonaScore >= 75 || reportesGravesValidados >= 3) {
      nivel = "rojo";
    } else if (maxZonaScore >= 50 || reportesGravesValidados >= 1) {
      if (nivel !== "rojo") nivel = "naranja";
    }

    const tituloMap = {
      rojo: "Alerta Roja Activa",
      naranja: "Alerta Naranja Activa",
      amarillo: "Vigilancia Preventiva (Amarilla)",
      verde: "Monitoreo Normal (Alerta Verde)",
    };

    const descripcion = clima?.enso?.descripcion
      ? `${clima.enso.estado}: ${clima.enso.descripcion}`
      : "Monitoreando indicadores oceánicos NOAA y reportes ciudadanos en vivo.";

    return {
      nivel,
      titulo: tituloMap[nivel],
      descripcion,
      styles: getRiskStyles(nivel),
    };
  }, [clima, reportesValidados, zonasCriticas]);

  // Últimas alertas reales provenientes de Neon
  const ultimasAlertas = useMemo(() => {
    return reportes.slice(0, 5).map((r) => ({
      id: r.id,
      tipo: r.tipo,
      estado: r.estado,
      nivel: normalizeRiskLevel(r.gravedad),
      ubicacion: r.ubicacion,
      descripcion: r.descripcion,
      hora: formatDatePE(r.created_at),
    }));
  }, [reportes]);

  const seleccionarEntrada = (entry: TerritorialEntry) => {
    const etiquetaTipo =
      entry.tipo === "region"
        ? "Región"
        : entry.tipo === "provincia"
        ? "Provincia"
        : "Distrito";

    setBuscarTarget({
      lat: entry.lat,
      lng: entry.lng,
      bounds: entry.bounds,
      tipo: entry.tipo,
      label: `${entry.nombre} (${etiquetaTipo})`,
      matchDep: entry.matchDep,
      matchProv: entry.matchProv,
      matchDist: entry.matchDist,
      nonce: Date.now(),
    });
    setBusqueda(entry.nombre);
    setSugerenciasAbiertas(false);
  };

  const ejecutarBusqueda = () => {
    const query = busqueda.trim();
    if (!query) return;

    if (sugerencias.length > 0) {
      const elegida = sugerencias[indiceSugerencia] || sugerencias[0];
      seleccionarEntrada(elegida);
    } else {
      alert(`No se encontró "${busqueda}" en la categoría seleccionada.`);
    }
  };

  const handleBuscarKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSugerenciasAbiertas(true);
      setIndiceSugerencia((prev) =>
        sugerencias.length ? (prev + 1) % sugerencias.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSugerenciasAbiertas(true);
      setIndiceSugerencia((prev) =>
        sugerencias.length ? (prev - 1 + sugerencias.length) % sugerencias.length : 0
      );
    } else if (e.key === "Escape") {
      setSugerenciasAbiertas(false);
    } else if (e.key === "Enter") {
      e.preventDefault();
      ejecutarBusqueda();
    }
  };

  const icenTexto =
    clima != null
      ? `${clima.icenActual > 0 ? "+" : ""}${clima.icenActual.toFixed(2)} °C`
      : "...";

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader
        title="Dashboard"
        subtitle="Resumen de riesgo nacional"
        reportesPendientes={reportesPendientes}
        alertaInfo={{
          nivel: alertaBanner.nivel,
          titulo: alertaBanner.titulo,
          descripcion: alertaBanner.descripcion,
        }}
        actions={
          <>
            <div className="flex flex-wrap xl:flex-nowrap gap-1.5">
              {[
                { id: "todos", label: "Todos", icon: Globe },
                { id: "distrito", label: "Distrito", icon: MapPin },
                { id: "provincia", label: "Provincia", icon: Map },
                { id: "region", label: "Región", icon: Globe },
              ].map(({ id, label, icon: Icon }) => {
                const activo = filtroActivo === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFiltroActivo(id)}
                    style={{
                      backdropFilter: "blur(14px)",
                      WebkitBackdropFilter: "blur(14px)",
                    }}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] tracking-[-0.01em] whitespace-nowrap transition-all cursor-pointer active:scale-[0.97] ${
                      activo
                        ? "bg-[#111111]/90 text-white font-medium"
                        : "bg-[#787880]/[0.12] hover:bg-[#787880]/[0.20] text-[#1C1C1E] font-normal"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 opacity-85 shrink-0" strokeWidth={1.6} />
                    {label}
                  </button>
                );
              })}
            </div>

            <div ref={buscadorRef} className="relative w-full md:w-auto shrink-0">
              <div className="bg-white rounded-full px-3.5 py-2 flex items-center w-full md:w-48 2xl:w-56">
                <button
                  type="button"
                  onClick={ejecutarBusqueda}
                  aria-label="Buscar en el mapa"
                  className="text-magic-muted hover:text-black cursor-pointer shrink-0"
                >
                  <Search className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={busqueda}
                  onFocus={() => setSugerenciasAbiertas(true)}
                  onChange={(e) => {
                    setBusqueda(e.target.value);
                    setSugerenciasAbiertas(true);
                  }}
                  onKeyDown={handleBuscarKeyDown}
                  placeholder="Buscar ciudad, distrito..."
                  className="bg-transparent border-none outline-none flex-1 min-w-0 text-[13px] focus:ring-0 ml-2 placeholder:text-magic-muted"
                />
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => {
                      setBusqueda("");
                      setSugerenciasAbiertas(false);
                    }}
                    aria-label="Limpiar búsqueda"
                    className="text-xs text-gray-400 hover:text-black ml-1 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>

              {sugerenciasAbiertas && busqueda.trim().length > 0 && (
                <div className="absolute right-0 left-0 md:left-auto md:w-80 top-12 bg-white rounded-2xl shadow-xl border border-black/10 py-1.5 z-50 max-h-72 overflow-y-auto">
                  {sugerencias.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-magic-muted">
                      Sin coincidencias para &quot;{busqueda}&quot;
                    </div>
                  ) : (
                    sugerencias.map((item, idx) => {
                      const badgeLabel =
                        item.tipo === "region"
                          ? "Región"
                          : item.tipo === "provincia"
                          ? "Provincia"
                          : item.isCapitalCity
                          ? "Ciudad / Distrito"
                          : "Distrito";
                      const badgeClass =
                        item.tipo === "region"
                          ? "bg-purple-50 text-purple-700"
                          : item.tipo === "provincia"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-gray-100 text-gray-700";

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setIndiceSugerencia(idx)}
                          onClick={() => seleccionarEntrada(item)}
                          className={`w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 transition cursor-pointer ${
                            idx === indiceSugerencia ? "bg-gray-100" : "hover:bg-gray-50"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-black truncate">
                              {item.nombre}
                              {item.capital ? ` (${item.capital})` : ""}
                            </p>
                            <p className="text-[11px] text-magic-muted truncate">
                              {item.subtitulo}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${badgeClass}`}
                          >
                            {badgeLabel}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </>
        }
      />

      <main className="px-6 md:px-8 pb-8 space-y-6">
        {/* 4 KPIs 100% reales (formato plano minimalista estilo Notificaciones) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-[1.5rem] p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <Thermometer className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-magic-muted truncate">
                  ICEN Niño 1+2
                </span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F5F5F7] text-gray-600 shrink-0">
                  {clima?.ultimoPeriodoNoaa || "NOAA"}
                </span>
              </div>
              <p className="text-[26px] font-semibold tracking-tight text-black leading-tight mt-1 tabular-nums">
                {icenTexto}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-[1.5rem] p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <CloudRain className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-magic-muted truncate">
                  Lluvia máx. hoy
                </span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#F5F5F7] text-gray-600 shrink-0">
                  {clima?.lluvia24hMax.ciudad || "Norte"}
                </span>
              </div>
              <p className="text-[26px] font-semibold tracking-tight text-black leading-tight mt-1 tabular-nums">
                {clima ? `${clima.lluvia24hMax.mm} mm` : "..."}
              </p>
            </div>
          </div>

          <Link
            href="/reportes"
            className="bg-white hover:bg-white/85 rounded-[1.5rem] p-5 flex items-start gap-3.5 transition group"
          >
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <MapPinCheck className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-magic-muted truncate">
                  Validados en mapa
                </span>
                <ChevronRight
                  className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform shrink-0"
                  strokeWidth={1.75}
                />
              </div>
              <p className="text-[26px] font-semibold tracking-tight text-black leading-tight mt-1 tabular-nums">
                {reportesValidados.length}
              </p>
            </div>
          </Link>

          <Link
            href="/reportes"
            className="bg-white hover:bg-white/85 rounded-[1.5rem] p-5 flex items-start gap-3.5 transition group"
          >
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <FileClock className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-magic-muted truncate">
                  Por validar · COER
                </span>
                <ChevronRight
                  className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform shrink-0"
                  strokeWidth={1.75}
                />
              </div>
              <p className="text-[26px] font-semibold tracking-tight text-black leading-tight mt-1 tabular-nums">
                {reportesPendientes.length}
              </p>
            </div>
          </Link>
        </div>

        {/* Mapa Nacional + Top Zonas Críticas */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 min-h-[550px]">
          <div className="xl:col-span-8 bg-white rounded-3xl p-3 relative flex flex-col shadow-sm border border-black/5 overflow-hidden h-[550px]">
            <div className="absolute top-6 left-6 z-10 pointer-events-none">
              <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl text-sm font-bold shadow-sm border border-black/5 flex items-center gap-2">
                Semáforo Nacional
                <span className="text-[11px] font-semibold text-magic-muted">
                  ({reportesValidados.filter((r) => r.latitud != null && r.longitud != null).length} pines)
                </span>
              </div>
            </div>
            <div className="w-full h-full rounded-2xl overflow-hidden relative">
              <MapWrapper
                onSelectDistrict={setDistritoSeleccionado}
                buscarTarget={buscarTarget}
                onClearTarget={() => setBuscarTarget(null)}
                geoData={geoCollection}
                reportes={reportes}
                regionRisks={regionRisks}
              />
            </div>
          </div>
          <div className="xl:col-span-4 h-[550px]">
            <TopZonas
              zonas={zonasCriticas}
              onSelectZona={(zona) => {
                if (zona.lat != null && zona.lng != null) {
                  setBuscarTarget({
                    lat: zona.lat,
                    lng: zona.lng,
                    zoom: 11,
                    tipo: "ciudad",
                    label: `${zona.nombre} (Zona Crítica)`,
                    nonce: Date.now(),
                  });
                }
              }}
            />
          </div>
        </div>

        {/* Gráficos Reales (NOAA + Open-Meteo) */}
        <ChartsSection
          serieNoaa={clima?.serieNoaa || []}
          ciudades={clima?.ciudades || []}
          fuenteNoaa={clima?.fuenteNoaa || "respaldo"}
          fuenteLluvia={clima?.fuenteLluvia || "respaldo"}
          cargando={cargandoClima}
        />

        {/* Últimas Alertas y Reportes Reales desde Neon (sin doble contenedor) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div>
              <h3 className="font-semibold text-[16px] text-black">Últimas Alertas y Reportes</h3>
              <p className="text-xs text-magic-muted">Sincronizado en vivo con Neon PostgreSQL</p>
            </div>
            <Link
              href="/reportes"
              className="text-xs font-medium text-[#1C1C1E] bg-[#787880]/[0.12] hover:bg-[#787880]/[0.20] px-3.5 py-1.5 rounded-full inline-flex items-center gap-1 transition"
            >
              Ver todas <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="space-y-2.5">
            {ultimasAlertas.length === 0 ? (
              <div className="bg-white rounded-[1.5rem] p-5 text-sm text-magic-muted flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
                No hay alertas ciudadanas registradas todavía.
              </div>
            ) : (
              ultimasAlertas.map((alerta) => (
                <Link
                  key={alerta.id}
                  href="/reportes"
                  className="bg-white hover:bg-white/85 rounded-[1.5rem] p-4 px-5 flex items-center justify-between gap-4 transition group"
                >
                  <div className="flex items-start sm:items-center gap-3.5 w-full min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0">
                      <IncidentIcon
                        tipo={alerta.tipo}
                        className="w-[18px] h-[18px] text-[#1C1C1E]"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-medium text-magic-muted">
                          REP-{alerta.id} · {alerta.estado}
                        </span>
                      </div>
                      <p className="font-semibold text-[14.5px] text-black mt-0.5 truncate">
                        {alerta.tipo}
                      </p>
                      <p className="text-[12px] text-gray-600 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 text-gray-400 shrink-0" strokeWidth={1.6} />
                        <span className="truncate">
                          {alerta.ubicacion} — {alerta.descripcion}
                        </span>
                      </p>
                    </div>
                    <div className="text-right hidden md:block shrink-0">
                      <span className="text-[11px] font-medium bg-[#F5F5F7] text-gray-600 px-3 py-1 rounded-full">
                        {alerta.hora}
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className="w-4 h-4 text-gray-400 group-hover:translate-x-0.5 transition-transform shrink-0"
                    strokeWidth={1.75}
                  />
                </Link>
              ))
            )}
          </div>
        </section>
      </main>

      <DistrictModal
        distrito={distritoSeleccionado}
        onClose={() => setDistritoSeleccionado(null)}
      />
    </div>
  );
}
