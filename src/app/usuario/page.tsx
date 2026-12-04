"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  ShieldCheck,
  Settings,
  LogOut,
  KeyRound,
  FileCheck2,
  Database,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";

type SessionUser = {
  id?: number | string;
  email?: string;
  nombre?: string;
};

export default function UsuarioPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    fetch("/api/session")
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  const cerrarSesion = async () => {
    await fetch("/api/logout", { method: "POST" }).catch(() => {});
    localStorage.removeItem("sesion_siren");
    router.push("/login");
    router.refresh();
  };

  const detalles = [
    {
      titulo: "Rol asignado",
      valor: "Administrador de Centro de Comando",
      tag: "COER",
      icon: ShieldCheck,
    },
    {
      titulo: "Autenticación",
      valor: "Cookie HttpOnly firmada (HMAC-SHA256)",
      tag: "Activa",
      icon: KeyRound,
    },
    {
      titulo: "Gestión de reportes",
      valor: "Validación y rechazo en tiempo real",
      tag: "Escritura",
      icon: FileCheck2,
    },
    {
      titulo: "Base de datos",
      valor: "Neon PostgreSQL conectado",
      tag: "En vivo",
      icon: Database,
    },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader
        title="Usuario"
        subtitle="Perfil de autoridad y sesión activa"
      />

      <main className="px-6 md:px-8 pb-8 space-y-6">
        {/* Tarjeta principal del perfil */}
        <div className="bg-white rounded-[1.5rem] p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#F5F5F7] flex items-center justify-center text-[#1C1C1E] shrink-0">
              <User className="w-5 h-5" strokeWidth={1.6} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] font-semibold tracking-tight text-black">
                  {cargando ? "Cargando..." : user?.nombre || "Admin COER"}
                </h2>
                <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-gray-600">
                  Sesión activa · COER
                </span>
              </div>
              <p className="text-[13px] text-magic-muted flex items-center gap-1.5 mt-1">
                <Mail className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.6} />
                {user?.email || "Operador autorizado"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/ajustes"
              className="px-4 py-2 rounded-full bg-[#F5F5F7] hover:bg-[#EBEBEF] text-xs font-medium text-[#1C1C1E] inline-flex items-center gap-1.5 transition"
            >
              <Settings className="w-3.5 h-3.5" strokeWidth={1.6} /> Ajustes
            </Link>
            <button
              type="button"
              onClick={cerrarSesion}
              className="px-4 py-2 rounded-full bg-[#F5F5F7] hover:bg-red-50 text-xs font-medium text-[#1C1C1E] hover:text-[#EF4444] inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} /> Cerrar Sesión
            </button>
          </div>
        </div>

        {/* Permisos y Seguridad sin doble contenedor */}
        <section className="space-y-3">
          <div className="px-1">
            <h3 className="font-semibold text-[15px] text-black">Permisos y Seguridad</h3>
            <p className="text-xs text-magic-muted">Credenciales y accesos habilitados para tu cuenta</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {detalles.map(({ titulo, valor, tag, icon: Icon }) => (
              <div
                key={titulo}
                className="bg-white rounded-[1.5rem] p-5 flex items-start gap-3.5"
              >
                <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-magic-muted">{titulo}</span>
                    <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-gray-600">
                      {tag}
                    </span>
                  </div>
                  <p className="text-[14.5px] font-semibold text-black mt-0.5">{valor}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
