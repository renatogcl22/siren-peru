"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";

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
    <div className="min-h-dvh w-full bg-white grid grid-cols-1 lg:grid-cols-2 p-3 sm:p-4 gap-4">
      {/* PANEL IZQUIERDO — Desenfoque orgánico morado/lavanda + frase editorial */}
      <div className="relative overflow-hidden rounded-[2rem] bg-[#F6F3FC] p-7 sm:p-10 lg:p-12 flex flex-col justify-between min-h-[240px] lg:min-h-full">
        {/* Capas difuminadas estilo mesh gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute -bottom-24 -left-16 w-[440px] h-[440px] rounded-full bg-[#8B5CF6]/65 blur-[100px]" />
          <div className="absolute bottom-8 left-1/3 w-[380px] h-[380px] rounded-full bg-[#A855F7]/55 blur-[110px]" />
          <div className="absolute top-1/4 -right-20 w-[360px] h-[360px] rounded-full bg-[#C4B5FD]/70 blur-[95px]" />
          <div className="absolute -top-20 -left-10 w-[320px] h-[320px] rounded-full bg-white/85 blur-[80px]" />
          <div className="absolute -bottom-16 right-4 w-[280px] h-[280px] rounded-full bg-[#DDD6FE]/80 blur-[85px]" />
        </div>

        {/* Marca arriba a la izquierda */}
        <div className="relative z-10 flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-[#111111]" strokeWidth={1.8} />
          <span className="text-[15px] font-semibold tracking-tight text-[#111111]">
            SIREN Perú
          </span>
        </div>

        {/* Frase abajo a la izquierda */}
        <div className="relative z-10 mt-12 lg:mt-0 max-w-md">
          <p className="text-sm font-normal text-[#1C1C1E]/75 mb-2.5">
            Monitoreo en tiempo real
          </p>
          <h2 className="text-2xl sm:text-3xl xl:text-[36px] font-semibold tracking-[-0.025em] leading-[1.15] text-[#111111]">
            Anticipa el riesgo climático y coordina la respuesta nacional.
          </h2>
        </div>
      </div>

      {/* PANEL DERECHO — Login minimalista */}
      <div className="flex items-center justify-center px-4 py-8 sm:p-10 lg:p-12">
        <div className="w-full max-w-[380px]">
          <div className="mb-8">
            <div className="w-10 h-10 rounded-full bg-[#F5F3FF] flex items-center justify-center mb-5">
              <Shield className="w-[18px] h-[18px] text-[#7C3AED]" strokeWidth={1.7} />
            </div>
            <h1 className="text-[28px] font-bold tracking-tight text-black leading-tight">
              Iniciar Sesión
            </h1>
            <p className="text-[13.5px] text-magic-muted leading-relaxed mt-2">
              Accede al Centro de Comando COER para gestionar alertas, reportes ciudadanos y protocolos.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="text-xs text-[#EF4444] bg-red-50 px-4 py-3 rounded-full text-center font-medium">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-[#1C1C1E] ml-3 block">
                Correo electrónico
              </label>
              <div className="bg-[#F5F5F7] focus-within:bg-[#EFEFF4] rounded-full px-4 py-3 flex items-center gap-2.5 transition">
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
              <label className="text-[13px] font-medium text-[#1C1C1E] ml-3 block">
                Contraseña
              </label>
              <div className="bg-[#F5F5F7] focus-within:bg-[#EFEFF4] rounded-full px-4 py-3 flex items-center gap-2.5 transition">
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
              className="w-full bg-[#111111] hover:bg-black text-white py-3.5 rounded-full font-medium text-sm transition mt-3 disabled:opacity-50 cursor-pointer active:scale-[0.98] inline-flex items-center justify-center gap-2"
            >
              <span>{cargando ? "Verificando..." : "Iniciar Sesión"}</span>
              {!cargando && <ArrowRight className="w-4 h-4" strokeWidth={1.75} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
