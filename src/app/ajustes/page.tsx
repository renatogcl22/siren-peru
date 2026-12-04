"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Database,
  CloudRain,
  ShieldCheck,
  Smartphone,
  Copy,
  Check,
  LogOut,
  ExternalLink,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";

type SessionInfo = {
  authenticated: boolean;
  user?: { email?: string; nombre?: string };
};

export default function AjustesPage() {
  const router = useRouter();
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [climaFuente, setClimaFuente] = useState<string>("Verificando...");
  const [dbEstado, setDbEstado] = useState<string>("Verificando...");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    fetch("/api/session")
      .then((r) => r.json())
      .then((d) => setSession(d))
      .catch(() => setSession({ authenticated: false }));

    fetch("/api/reportes")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((rows) =>
        setDbEstado(
          Array.isArray(rows)
            ? `Conectada · ${rows.length} reportes registrados`
            : "Conectada"
        )
      )
      .catch(() => setDbEstado("Error de conexión"));

    fetch("/api/clima")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) =>
        setClimaFuente(
          `NOAA (${d.fuenteNoaa === "en_vivo" ? "En vivo" : "Respaldo"}) · Open-Meteo (${d.fuenteLluvia === "en_vivo" ? "En vivo" : "Respaldo"})`
        )
      )
      .catch(() => setClimaFuente("Sin respuesta"));
  }, []);

  const copiarEnlaceCiudadano = async () => {
    const url = `${window.location.origin}/reportaloya`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      alert(`Comparte este enlace: ${url}`);
    }
  };

  const cerrarSesion = async () => {
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    localStorage.removeItem("sesion_siren");
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader
        title="Ajustes"
        subtitle="Estado de conexiones, sesión y enlace ciudadano"
      />

      <main className="px-6 md:px-8 pb-8 space-y-4">
        {/* Estado de Integraciones */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-[1.5rem] p-5 md:p-6 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <Database className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-magic-muted">Base de Datos</span>
                <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-gray-600">
                  Neon
                </span>
              </div>
              <h2 className="font-semibold text-[15px] text-black mt-0.5">Neon PostgreSQL</h2>
              <p className="text-[12.5px] text-gray-600 mt-1">{dbEstado}</p>
            </div>
          </div>

          <div className="bg-white rounded-[1.5rem] p-5 md:p-6 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <CloudRain className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-magic-muted">Fuentes en vivo</span>
                <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-gray-600">
                  API
                </span>
              </div>
              <h2 className="font-semibold text-[15px] text-black mt-0.5">Fuentes Climáticas</h2>
              <p className="text-[12.5px] text-gray-600 mt-1">{climaFuente}</p>
            </div>
          </div>
        </div>

        {/* App Ciudadana PWA */}
        <div className="bg-white rounded-[1.5rem] p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <Smartphone className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-magic-muted">PWA pública · sin login</p>
              <h2 className="font-semibold text-[15px] text-black mt-0.5">
                App Ciudadana — Reporta Lo Ya
              </h2>
              <p className="text-[12.5px] text-gray-600 mt-1">
                Enlace público para que la población envíe alertas con GPS directo a la bandeja.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copiarEnlaceCiudadano}
              className="px-4 py-2 rounded-full bg-[#F5F5F7] hover:bg-[#EBEBEF] text-[#1C1C1E] text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
            >
              {copiado ? (
                <Check className="w-3.5 h-3.5 text-[#1C1C1E]" strokeWidth={1.8} />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#1C1C1E]" strokeWidth={1.6} />
              )}
              {copiado ? "Copiado" : "Copiar enlace"}
            </button>
            <Link
              href="/reportaloya"
              target="_blank"
              className="px-4 py-2 rounded-full bg-[#111111] text-white hover:bg-black text-xs font-medium flex items-center gap-1.5 transition"
            >
              Abrir <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.6} />
            </Link>
          </div>
        </div>

        {/* Sesión y Seguridad */}
        <div className="bg-white rounded-[1.5rem] p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-magic-muted">Seguridad · HttpOnly</p>
              <h2 className="font-semibold text-[15px] text-black mt-0.5">Sesión de Autoridad</h2>
              <p className="text-[12.5px] text-gray-600 mt-1">
                {session?.user?.email
                  ? `Conectado como ${session.user.nombre || "Admin COER"} (${session.user.email}) · cookie firmada`
                  : "Sesión verificada por servidor"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={cerrarSesion}
            className="px-4 py-2 rounded-full bg-[#F5F5F7] hover:bg-red-50 text-[#1C1C1E] hover:text-[#EF4444] text-xs font-medium flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} /> Cerrar Sesión
          </button>
        </div>
      </main>
    </div>
  );
}
