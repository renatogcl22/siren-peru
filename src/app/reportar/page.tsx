"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { ChevronLeft, MapPin, Navigation } from "lucide-react";
import Link from "next/link";
import LiquidSelect from "@/components/LiquidSelect";
import PageHeader from "@/components/PageHeader";

const MapaSelector = dynamic(() => import("@/components/MapaSelector"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-gray-100 animate-pulse flex items-center justify-center text-xs text-gray-400">
      Cargando mapa...
    </div>
  ),
});

function FormularioReportarInner() {
  const searchParams = useSearchParams();
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);

  const [tipo, setTipo] = useState("Inundación");
  const [gravedad, setGravedad] = useState("Alta (Peligro inminente)");
  const [ubicacion, setUbicacion] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    const latParam = searchParams.get("lat");
    const lngParam = searchParams.get("lng");
    const zonaParam = searchParams.get("zona");
    if (latParam && lngParam) {
      const lat = Number(latParam);
      const lng = Number(lngParam);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        setPosition({ lat, lng });
      }
    }
    if (zonaParam) {
      setUbicacion(zonaParam);
    }
  }, [searchParams]);

  const usarGPS = () => {
    if (!navigator.geolocation) {
      alert("Tu navegador no soporta GPS. Haz clic directo en el mapa.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => alert("No pudimos obtener tu ubicación GPS. Marca el punto en el mapa.")
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);

    try {
      const res = await fetch("/api/reportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo,
          ubicacion,
          descripcion,
          gravedad,
          latitud: position?.lat ?? null,
          longitud: position?.lng ?? null,
        }),
      });

      if (res.ok) {
        setEnviado(true);
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Error al guardar en la base de datos");
      }
    } catch {
      alert("Error de conexión");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader
        title="Nuevo Reporte"
        subtitle="Registro manual de incidencia georreferenciada"
        actions={
          <Link
            href="/reportes"
            className="bg-white text-magic-text px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-gray-50 transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Volver a Bandeja
          </Link>
        }
      />

      <main className="px-6 md:px-8 pb-8">
        <div className="bg-white rounded-3xl p-8 max-w-3xl">
        {enviado ? (
          <div className="text-center py-10">
            <div className="text-6xl mb-4">✅</div>
            <h2 className="text-2xl font-bold mb-2">¡Reporte Guardado!</h2>
            <p className="text-magic-muted mb-6">
              Tu incidencia ha sido registrada en Neon y quedó pendiente de validación.
              {position ? " Al validarse aparecerá en el Semáforo Nacional." : ""}
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setEnviado(false);
                  setUbicacion("");
                  setDescripcion("");
                  setPosition(null);
                }}
                className="bg-magic-text text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-black transition cursor-pointer"
              >
                Hacer otro reporte
              </button>
              <Link
                href="/reportes"
                className="bg-gray-100 text-magic-text px-6 py-2.5 rounded-xl font-semibold hover:bg-gray-200 transition"
              >
                Ir a Bandeja
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="mb-4">
              <h1 className="text-2xl font-bold tracking-tight">Nuevo Reporte de Incidencia</h1>
              <p className="text-sm text-magic-muted mt-1">
                Registra un evento en el sistema. Si marcas el punto en el mapa, aparecerá como pin al validarse.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold ml-1">Tipo de Incidencia</label>
                <LiquidSelect
                  fullWidth
                  icon="dot"
                  value={tipo}
                  options={[
                    "Inundación",
                    "Huaico",
                    "Desborde de río",
                    "Corte de agua",
                    "Corte de luz",
                    "Vía bloqueada",
                    "Otro",
                  ].map((v) => ({ value: v, label: v }))}
                  onChange={setTipo}
                  ariaLabel="Tipo de Incidencia"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold ml-1">Nivel de Gravedad</label>
                <LiquidSelect
                  fullWidth
                  icon="dot"
                  value={gravedad}
                  options={[
                    "Baja (Informativo)",
                    "Media (Requiere atención)",
                    "Alta (Peligro inminente)",
                  ].map((v) => ({ value: v, label: v }))}
                  onChange={setGravedad}
                  ariaLabel="Nivel de Gravedad"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold ml-1">Ubicación / Referencia</label>
              <input
                type="text"
                value={ubicacion}
                onChange={(e) => setUbicacion(e.target.value)}
                placeholder="Ej. Av. Sánchez Cerro, Piura"
                className="bg-gray-50 rounded-xl px-4 py-3 text-sm outline-none"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold ml-1">
                  Punto exacto en el mapa (recomendado)
                </label>
                <button
                  type="button"
                  onClick={usarGPS}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-black bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" /> Usar mi GPS
                </button>
              </div>
              <div className="h-56 rounded-2xl overflow-hidden border border-black/10 relative">
                <MapaSelector position={position} setPosition={setPosition} />
              </div>
              {position ? (
                <p className="text-xs text-[#059669] font-medium flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Coordenadas marcadas: {position.lat.toFixed(4)},{" "}
                  {position.lng.toFixed(4)}
                </p>
              ) : (
                <p className="text-xs text-magic-muted">
                  Haz clic en el mapa si quieres geolocalizar el reporte en el Dashboard.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold ml-1">Descripción del problema</label>
              <textarea
                rows={3}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Describe brevemente lo que está ocurriendo..."
                className="bg-gray-50 rounded-xl px-4 py-3 text-sm outline-none resize-none"
                required
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full bg-magic-text text-white py-4 rounded-xl font-bold hover:bg-black transition mt-2 disabled:opacity-50 cursor-pointer"
            >
              {cargando ? "Guardando en la nube..." : "Enviar Reporte"}
            </button>
          </form>
        )}
        </div>
      </main>
    </div>
  );
}

export default function FormularioReportarPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-magic-muted font-medium">Cargando formulario...</div>
      }
    >
      <FormularioReportarInner />
    </Suspense>
  );
}
