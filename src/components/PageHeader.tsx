"use client";

import { useEffect, useState, ReactNode, useRef } from "react";
import Link from "next/link";
import {
  Bell,
  Clock,
  X,
  Activity,
  ChevronRight,
  MapPin,
  CheckCircle2,
} from "lucide-react";
import { formatDatePE } from "@/lib/geoUtils";

export type HeaderReporte = {
  id: number;
  tipo: string;
  ubicacion: string;
  estado: string;
  created_at?: string;
};

export type HeaderAlertInfo = {
  nivel: "rojo" | "naranja" | "amarillo" | "verde";
  titulo: string;
  descripcion: string;
};

export default function PageHeader({
  title,
  subtitle,
  actions,
  reportesPendientes: externalPendientes,
  alertaInfo: externalAlerta,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
  reportesPendientes?: HeaderReporte[];
  alertaInfo?: HeaderAlertInfo;
}) {
  const [horaActual, setHoraActual] = useState("");
  const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const [pendientesInternos, setPendientesInternos] = useState<HeaderReporte[]>([]);
  const [alertaInterna, setAlertaInterna] = useState<HeaderAlertInfo>({
    nivel: "verde",
    titulo: "Monitoreo Activo",
    descripcion: "Indicadores oceánicos NOAA y reportes ciudadanos sincronizados.",
  });

  useEffect(() => {
    const updateClock = () => {
      const ahora = new Date();
      setHoraActual(
        ahora.toLocaleDateString("es-PE", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }) +
          " | " +
          ahora.toLocaleTimeString("es-PE", {
            hour: "2-digit",
            minute: "2-digit",
          })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const el = headerRef.current?.parentElement;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 10);
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Si la página no pasó reportes/alerta por props, los cargamos automáticamente
  useEffect(() => {
    if (externalPendientes !== undefined) return;
    fetch(`/api/reportes?t=${Date.now()}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) {
          setPendientesInternos(
            data.filter((r: HeaderReporte) => r.estado === "En validación")
          );
        }
      })
      .catch(() => {});
  }, [externalPendientes]);

  useEffect(() => {
    if (externalAlerta !== undefined) return;
    fetch("/api/clima")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.enso) {
          const nivel = data.enso.nivel || "verde";
          const tituloMap: Record<string, string> = {
            rojo: "Alerta Roja Activa",
            naranja: "Alerta Naranja Activa",
            amarillo: "Vigilancia Preventiva",
            verde: "Monitoreo Normal",
          };
          setAlertaInterna({
            nivel,
            titulo: tituloMap[nivel] || "Monitoreo Activo",
            descripcion: `${data.enso.estado}: ${data.enso.descripcion}`,
          });
        }
      })
      .catch(() => {});
  }, [externalAlerta]);

  const reportesPendientes = externalPendientes ?? pendientesInternos;
  const alertaInfo = externalAlerta ?? alertaInterna;

  return (
    <>
      <header
        ref={headerRef}
        style={
          scrolled
            ? {
                background:
                  "linear-gradient(180deg, rgba(245, 245, 247, 0.76) 0%, rgba(245, 245, 247, 0.54) 100%)",
                backdropFilter: "blur(20px) saturate(165%)",
                WebkitBackdropFilter: "blur(20px) saturate(165%)",
              }
            : undefined
        }
        className={`sticky top-0 px-6 md:px-8 py-5 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3 z-40 shrink-0 transition-all duration-300 ${
          scrolled ? "rounded-b-3xl" : "bg-transparent"
        }`}
      >
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <p className="text-sm text-magic-muted">{subtitle}</p>
            <span className="text-gray-300">•</span>
            <p className="text-sm text-magic-muted font-normal tabular-nums inline-flex items-center gap-1.5 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-magic-muted" strokeWidth={1.6} />
              <span>{horaActual || "Sincronizando..."}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 w-full xl:w-auto justify-end">
          {actions && (
            <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5">
              {actions}
            </div>
          )}

          <button
            type="button"
            onClick={() => setNotificacionesAbiertas(true)}
            aria-label="Abrir notificaciones"
            className="w-10 h-10 bg-white rounded-full flex items-center justify-center relative hover:bg-gray-50 transition cursor-pointer shrink-0"
          >
            <Bell className="w-[18px] h-[18px] text-magic-text" strokeWidth={1.8} />
            {(reportesPendientes.length > 0 || alertaInfo.nivel === "rojo") && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#EF4444] rounded-full border border-white" />
            )}
          </button>
        </div>
      </header>

      {/* Panel flotante minimalista plano de Notificaciones (con fondo desenfocado a la izquierda) */}
      {notificacionesAbiertas && (
        <div
          className="fixed inset-0 z-[90] flex justify-end p-3 md:p-4 bg-black/15 backdrop-blur-md"
          onClick={() => setNotificacionesAbiertas(false)}
        >
          <aside
            className="w-full max-w-[360px] h-full bg-white rounded-[2rem] p-5 md:p-6 flex flex-col text-magic-text overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#F5F5F7] flex items-center justify-center">
                  <Bell className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
                </div>
                <div>
                  <h3 className="font-semibold text-[16px] tracking-tight text-black">
                    Notificaciones
                  </h3>
                  <p className="text-[11px] text-magic-muted">
                    {reportesPendientes.length > 0
                      ? `${reportesPendientes.length} pendiente(s) de validación`
                      : "Todo al día"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotificacionesAbiertas(false)}
                aria-label="Cerrar notificaciones"
                className="w-9 h-9 rounded-full bg-[#F5F5F7] hover:bg-gray-200/80 flex items-center justify-center text-[#1C1C1E] transition cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5">
              <Link
                href={`/protocolos?nivel=${alertaInfo.nivel}`}
                onClick={() => setNotificacionesAbiertas(false)}
                className="block p-3.5 rounded-2xl bg-[#F5F5F7] hover:bg-[#ECECF0] transition"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5">
                    <Activity className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="text-[13px] font-semibold text-black truncate">
                        {alertaInfo.titulo}
                      </p>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white text-gray-600 shrink-0">
                        NOAA
                      </span>
                    </div>
                    <p className="text-[12px] text-gray-600 leading-relaxed">
                      {alertaInfo.descripcion}
                    </p>
                  </div>
                </div>
              </Link>

              {reportesPendientes.length > 0 ? (
                reportesPendientes.slice(0, 6).map((r) => (
                  <Link
                    key={r.id}
                    href="/reportes"
                    onClick={() => setNotificacionesAbiertas(false)}
                    className="block p-3.5 rounded-2xl bg-[#F5F5F7] hover:bg-[#ECECF0] transition group"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5">
                        <Clock className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[12px] font-medium text-magic-muted">
                            Pendiente de validar · REP-{r.id}
                          </p>
                          <ChevronRight
                            className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform shrink-0"
                            strokeWidth={1.75}
                          />
                        </div>
                        <p className="text-[13px] font-semibold text-black mt-0.5 truncate">
                          {r.tipo}
                        </p>
                        <p className="text-[11px] text-gray-600 flex items-center gap-1 mt-1 truncate">
                          <MapPin className="w-3 h-3 text-gray-400 shrink-0" strokeWidth={1.6} />
                          <span className="truncate">{r.ubicacion}</span>
                        </p>
                        <p className="text-[10px] text-gray-400 mt-1.5">
                          {formatDatePE(r.created_at)}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="p-4 rounded-2xl bg-[#F5F5F7] flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-gray-500 shrink-0" strokeWidth={1.6} />
                  <p className="text-xs text-gray-600">
                    No hay reportes ciudadanos pendientes de validación.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-4 mt-2 shrink-0">
              <Link
                href="/reportes"
                onClick={() => setNotificacionesAbiertas(false)}
                className="w-full py-2.5 px-4 rounded-full bg-[#111111] hover:bg-black text-xs font-medium text-white flex items-center justify-center gap-2 transition"
              >
                Abrir Bandeja de Reportes
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
