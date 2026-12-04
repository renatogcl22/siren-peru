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
    <div className="min-h-dvh w-full bg-[#F5F5F7] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] bg-white rounded-[2rem] p-7 sm:p-8">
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
            className="w-full bg-[#111111] hover:bg-black text-white py-3.5 rounded-full font-medium text-sm transition mt-2 disabled:opacity-50 cursor-pointer active:scale-[0.98] inline-flex items-center justify-center gap-2"
          >
            <span>{cargando ? "Verificando..." : "Iniciar Sesión"}</span>
            {!cargando && <ArrowRight className="w-4 h-4" strokeWidth={1.75} />}
          </button>
        </form>
      </div>
    </div>
  );
}
