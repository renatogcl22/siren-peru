"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Shield } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="flex h-screen w-full items-center justify-center bg-magic-bg p-4">
      <div className="bg-white p-8 rounded-3xl w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-magic-text rounded-xl flex items-center justify-center text-white mb-4">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold">SIREN-PERÚ</h1>
          <p className="text-sm text-magic-muted">Acceso para Autoridades (COER)</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <p className="text-sm text-[#EF4444] text-center bg-red-50 p-2.5 rounded-lg font-medium border border-red-100">
              {error}
            </p>
          )}

          <div>
            <label className="text-sm font-semibold ml-1">Correo Electrónico</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-gray-50 rounded-xl px-4 py-3 mt-1 text-sm outline-none"
              placeholder="admin@siren.pe"
              required
            />
          </div>
          <div>
            <label className="text-sm font-semibold ml-1">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-gray-50 rounded-xl px-4 py-3 mt-1 text-sm outline-none"
              placeholder="••••••••"
              required
            />
          </div>
          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-magic-text text-white py-3 rounded-xl font-bold hover:bg-black transition mt-4 disabled:opacity-50 cursor-pointer"
          >
            {cargando ? "Verificando..." : "Iniciar Sesión"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-black/5 text-center">
          <p className="text-xs text-magic-muted mb-2">¿Eres ciudadano y quieres reportar una emergencia?</p>
          <Link
            href="/reportaloya"
            className="text-xs font-bold text-[#EF4444] hover:underline"
          >
            Ir a Reporta Lo Ya (sin iniciar sesión) →
          </Link>
        </div>
      </div>
    </div>
  );
}
