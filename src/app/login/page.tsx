"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Shield,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ChevronRight,
  MapPin,
  ArrowRight,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError("");

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        router.push("/");
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Correo o contraseña incorrectos.");
      }
    } catch {
      setError("Error de conexión con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#F5F5F7] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] space-y-3.5">
        {/* Tarjeta principal de acceso (plana, sin bordes ni sombras) */}
        <div className="bg-white rounded-[2rem] p-7 sm:p-8">
          <div className="flex items-center gap-3.5 mb-7">
            <div className="w-11 h-11 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div>
              <h1 className="text-[22px] font-bold tracking-tight text-black leading-tight">
                SIREN Perú
              </h1>
              <p className="text-xs text-magic-muted mt-0.5">
                Centro de Comando · Acceso COER
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="text-xs text-[#EF4444] bg-red-50 px-4 py-3 rounded-2xl font-medium">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#1C1C1E] ml-1 block">
                Correo electrónico
              </label>
              <div className="bg-[#F5F5F7] focus-within:bg-[#EFEFF4] rounded-2xl px-4 py-3 flex items-center gap-2.5 transition">
                <Mail className="w-4 h-4 text-gray-400 shrink-0" strokeWidth={1.6} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent text-sm text-black outline-none placeholder:text-magic-muted"
                  placeholder="admin@siren.pe"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#1C1C1E] ml-1 block">
                Contraseña
              </label>
              <div className="bg-[#F5F5F7] focus-within:bg-[#EFEFF4] rounded-2xl px-4 py-3 flex items-center gap-2.5 transition">
                <Lock className="w-4 h-4 text-gray-400 shrink-0" strokeWidth={1.6} />
                <input
                  type={mostrarPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-transparent text-sm text-black outline-none placeholder:text-magic-muted"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword((prev) => !prev)}
                  aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="text-gray-400 hover:text-black transition cursor-pointer shrink-0"
                >
                  {mostrarPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.6} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.6} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="w-full bg-[#111111] hover:bg-black text-white py-3.5 rounded-full font-medium text-sm transition mt-2 disabled:opacity-50 cursor-pointer active:scale-[0.98] inline-flex items-center justify-center gap-2"
            >
              <span>{cargando ? "Verificando..." : "Iniciar Sesión"}</span>
              {!cargando && <ArrowRight className="w-4 h-4" strokeWidth={1.75} />}
            </button>
          </form>
        </div>

        {/* Tarjeta independiente para acceso ciudadano (mismo formato minimalista de Notificaciones) */}
        <Link
          href="/reportaloya"
          className="bg-white hover:bg-white/85 rounded-[1.5rem] p-4 px-5 flex items-center justify-between gap-3 transition group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0">
              <MapPin className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <p className="text-[11.5px] font-medium text-magic-muted truncate">
                ¿Reportas una emergencia?
              </p>
              <p className="text-[14px] font-semibold text-black truncate">
                Ir a Reporta Lo Ya
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-gray-600">
              Sin login
            </span>
            <ChevronRight
              className="w-4 h-4 text-gray-400 group-hover:translate-x-0.5 transition-transform"
              strokeWidth={1.75}
            />
          </div>
        </Link>
      </div>
    </div>
  );
}
