"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import {
  CheckCircle2,
  Navigation,
  MapPin,
  Clock,
  Send,
  Waves,
  Mountain,
  CloudRain,
  FileWarning,
} from "lucide-react";

const MapaSelector = dynamic(() => import("@/components/MapaSelector"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-[#F5F5F7] animate-pulse flex items-center justify-center text-xs text-magic-muted">
      Cargando mapa...
    </div>
  ),
});

const TIPOS_EMERGENCIA = [
  { id: "Inundación", label: "Inundación", icon: Waves },
  { id: "Huaico", label: "Huaico", icon: Mountain },
  { id: "Desborde", label: "Desborde", icon: CloudRain },
  { id: "Otro", label: "Otro", icon: FileWarning },
] as const;

const GRAVEDADES = [
  { label: "Baja", value: "Baja (Informativo)" },
  { label: "Media", value: "Media (Requiere atención)" },
  { label: "Alta", value: "Alta (Peligro inminente)" },
] as const;

export default function ReportaLoYaPage() {
  const [mounted, setMounted] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [buscandoGPS, setBuscandoGPS] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [horaActual, setHoraActual] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [tipo, setTipo] = useState("Inundación");
  const [gravedad, setGravedad] = useState("Alta (Peligro inminente)");
  const [ubicacion, setUbicacion] = useState("");
  const [descripcion, setDescripcion] = useState("");

  useEffect(() => {
    setMounted(true);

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

    if (navigator.geolocation) {
      setBuscandoGPS(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setBuscandoGPS(false);
        },
        () => {
          setBuscandoGPS(false);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }

    return () => clearInterval(timer);
  }, []);

  const obtenerUbicacionActual = () => {
    if (!navigator.geolocation) {
      alert("Tu navegador no soporta GPS. Toca directamente en el mapa.");
      return;
    }
    setBuscandoGPS(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setBuscandoGPS(false);
      },
      () => {
        setBuscandoGPS(false);
        alert("No pudimos obtener tu GPS. Toca directamente en el mapa para marcar el punto.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!position) {
      alert("Por favor, toca el mapa para ubicar la emergencia o usa el botón de GPS.");
      return;
    }

    setCargando(true);
    try {
      const ubicacionFinal =
        ubicacion.trim() ||
        `GPS (${position.lat.toFixed(4)}, ${position.lng.toFixed(4)})`;

      const res = await fetch("/api/reportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo,
          ubicacion: ubicacionFinal,
          descripcion,
          gravedad,
          latitud: position.lat,
          longitud: position.lng,
        }),
      });

      if (res.ok) setEnviado(true);
      else alert("Error al enviar el reporte");
    } catch {
      alert("Error de conexión con el servidor");
    } finally {
      setCargando(false);
    }
  };

  if (!mounted) return null;

  if (enviado) {
    return (
      <div className="min-h-dvh bg-[#F5F5F7] flex items-center justify-center p-4 sm:p-6">
        <div className="bg-white rounded-[2rem] p-8 sm:p-10 w-full max-w-md text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#F5F5F7] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-[#1C1C1E]" strokeWidth={1.6} />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-black">Alerta enviada</h2>
            <p className="text-sm text-magic-muted mt-2 leading-relaxed">
              Tu reporte con ubicación GPS ya llegó al Centro de Comando SIREN y será verificado por las autoridades.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEnviado(false);
              setDescripcion("");
              setUbicacion("");
              setPosition(null);
            }}
            className="w-full bg-[#111111] hover:bg-black text-white py-3.5 px-6 rounded-full font-medium text-sm transition cursor-pointer active:scale-[0.98]"
          >
            Enviar otro reporte
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 10)}
      className="h-dvh overflow-y-auto bg-[#F5F5F7] text-black"
    >
      {/* Header minimalista fijo y translúcido al bajar (mismo estilo del Dashboard) */}
      <header
        style={
          scrolled
            ? {
                background:
                  "linear-gradient(180deg, rgba(245, 245, 247, 0.8) 0%, rgba(245, 245, 247, 0.58) 100%)",
                backdropFilter: "blur(20px) saturate(165%)",
                WebkitBackdropFilter: "blur(20px) saturate(165%)",
              }
            : undefined
        }
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled ? "rounded-b-3xl" : "bg-transparent"
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 md:px-8 py-4 sm:py-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-black leading-tight truncate">
              Reporta Lo Ya
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
              <p className="text-xs sm:text-sm text-magic-muted">SIREN Perú</p>
              <span className="text-gray-300 hidden sm:inline">•</span>
              <p className="text-xs sm:text-sm text-magic-muted font-normal tabular-nums hidden sm:inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-magic-muted" strokeWidth={1.6} />
                <span>{horaActual || "Sincronizando..."}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={obtenerUbicacionActual}
            className="bg-white hover:bg-gray-50 text-[#1C1C1E] px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-2 transition cursor-pointer shrink-0 active:scale-[0.97]"
          >
            <Navigation
              className={`w-3.5 h-3.5 ${buscandoGPS ? "animate-pulse" : ""}`}
              strokeWidth={1.7}
            />
            <span>{buscandoGPS ? "Ubicando..." : position ? "Actualizar GPS" : "Usar GPS"}</span>
          </button>
        </div>
      </header>

      {/* Contenido responsive: 1 columna cómoda en móvil, 2 columnas equilibradas en escritorio */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 md:px-8 pb-10 pt-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Columna del Mapa */}
          <div className="lg:col-span-6 space-y-3">
            <div className="bg-white rounded-3xl p-2.5 shadow-sm border border-black/5 relative h-64 sm:h-80 lg:h-[450px]">
              <div className="absolute top-5 right-5 z-[400]">
                <button
                  type="button"
                  onClick={obtenerUbicacionActual}
                  className="bg-white/95 backdrop-blur-md w-10 h-10 rounded-full shadow-md border border-black/5 flex items-center justify-center text-[#111111] active:scale-95 transition cursor-pointer"
                  title="Actualizar mi ubicación GPS"
                  aria-label="Actualizar mi ubicación GPS"
                >
                  <Navigation className="w-4 h-4" strokeWidth={1.7} />
                </button>
              </div>
              <div className="h-full rounded-2xl overflow-hidden relative">
                <MapaSelector position={position} setPosition={setPosition} />
              </div>
            </div>

            {/* Tarjeta plana de estado de ubicación */}
            <div className="bg-white rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-black truncate">
                    {position ? "Ubicación capturada" : "Selecciona el punto en el mapa"}
                  </p>
                  <p className="text-[11px] text-magic-muted truncate tabular-nums">
                    {position
                      ? `${position.lat.toFixed(4)}, ${position.lng.toFixed(4)}`
                      : "Toca el mapa o presiona Usar GPS"}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-[#F5F5F7] text-gray-600 shrink-0">
                {position ? "Listo" : "Pendiente"}
              </span>
            </div>
          </div>

          {/* Columna del Formulario */}
          <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-4">
            {/* Tarjeta 1: Tipo de emergencia */}
            <div className="bg-white rounded-[1.5rem] p-5 space-y-3">
              <label className="text-[14px] font-semibold text-black block">
                ¿Qué está pasando?
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {TIPOS_EMERGENCIA.map(({ id, label, icon: Icon }) => {
                  const activo = tipo === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTipo(id)}
                      className={`py-3 px-3.5 rounded-2xl text-[13px] transition-all cursor-pointer flex items-center gap-2.5 active:scale-[0.98] ${
                        activo
                          ? "bg-[#111111] text-white font-medium"
                          : "bg-[#F5F5F7] hover:bg-[#ECECF0] text-[#1C1C1E] font-normal"
                      }`}
                    >
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          activo ? "text-white" : "text-[#1C1C1E]"
                        }`}
                        strokeWidth={1.6}
                      />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tarjeta 2: Gravedad + Referencia + Descripción */}
            <div className="bg-white rounded-[1.5rem] p-5 space-y-4">
              <div>
                <label className="text-[14px] font-semibold text-black mb-2.5 block">
                  Nivel de gravedad
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {GRAVEDADES.map((g) => {
                    const activo = gravedad === g.value;
                    return (
                      <button
                        key={g.label}
                        type="button"
                        onClick={() => setGravedad(g.value)}
                        className={`py-2.5 rounded-full text-[13px] transition-all cursor-pointer active:scale-[0.97] ${
                          activo
                            ? "bg-[#111111] text-white font-medium"
                            : "bg-[#F5F5F7] hover:bg-[#ECECF0] text-[#1C1C1E] font-normal"
                        }`}
                      >
                        {g.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[13px] font-semibold text-black mb-1.5 block">
                  Referencia / Calle o distrito{" "}
                  <span className="font-normal text-magic-muted">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={ubicacion}
                  onChange={(e) => setUbicacion(e.target.value)}
                  placeholder="Ej. Puente Bolognesi, Piura"
                  className="w-full bg-[#F5F5F7] focus:bg-[#EFEFF4] rounded-2xl px-4 py-3 text-sm outline-none transition placeholder:text-magic-muted"
                />
              </div>

              <div>
                <label className="text-[13px] font-semibold text-black mb-1.5 block">
                  Descripción breve
                </label>
                <textarea
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Ej. El río se está desbordando y el agua ya llega a las viviendas..."
                  className="w-full bg-[#F5F5F7] focus:bg-[#EFEFF4] rounded-2xl px-4 py-3 text-sm outline-none resize-none transition placeholder:text-magic-muted"
                  rows={3}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={cargando}
                className="w-full bg-[#EF4444] hover:bg-[#DC2626] text-white py-3.5 rounded-full font-semibold text-[15px] active:scale-[0.98] transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" strokeWidth={1.8} />
                {cargando ? "Enviando alerta..." : "Enviar alerta"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
