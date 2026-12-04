"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Play, Droplets, AlertTriangle, ShieldAlert } from "lucide-react";
import { getRiskStyles, RiskLevel } from "@/lib/geoUtils";
import LiquidSelect from "@/components/LiquidSelect";
import PageHeader from "@/components/PageHeader";

type ZonaPerfil = {
  nombre: string;
  poblacionBase: number;
  umbralCriticoMm: number;
  infraestructuraBase: number;
  rutasVulnerables: number;
  sectoresCriticos: string;
};

const PERFILES_ZONA: Record<string, ZonaPerfil> = {
  Piura: {
    nombre: "Piura",
    poblacionBase: 145000,
    umbralCriticoMm: 60,
    infraestructuraBase: 28,
    rutasVulnerables: 8,
    sectoresCriticos: "Bajo Piura, Catacaos, Castilla y cuenca ciega El Chilcal",
  },
  Tumbes: {
    nombre: "Tumbes",
    poblacionBase: 72000,
    umbralCriticoMm: 55,
    infraestructuraBase: 16,
    rutasVulnerables: 6,
    sectoresCriticos: "Pampas de Hospital, San Jacinto y ribera del río Tumbes",
  },
  Chiclayo: {
    nombre: "Chiclayo",
    poblacionBase: 165000,
    umbralCriticoMm: 50,
    infraestructuraBase: 32,
    rutasVulnerables: 7,
    sectoresCriticos: "José Leonardo Ortiz, La Victoria y drenaje urbano central",
  },
  Trujillo: {
    nombre: "Trujillo",
    poblacionBase: 190000,
    umbralCriticoMm: 45,
    infraestructuraBase: 35,
    rutasVulnerables: 9,
    sectoresCriticos: "Quebradas San Ildefonso, El León, El Porvenir y Víctor Larco",
  },
  Chimbote: {
    nombre: "Chimbote",
    poblacionBase: 110000,
    umbralCriticoMm: 55,
    infraestructuraBase: 20,
    rutasVulnerables: 5,
    sectoresCriticos: "Zonas bajas costeras y cuenca del río Lacramarca",
  },
  Lima: {
    nombre: "Lima",
    poblacionBase: 260000,
    umbralCriticoMm: 35,
    infraestructuraBase: 48,
    rutasVulnerables: 12,
    sectoresCriticos: "Chosica, Chaclacayo, Punta Hermosa y cuenca del río Rímac",
  },
};

export default function SimuladorPage() {
  const [lluvia, setLluvia] = useState(50);
  const [zona, setZona] = useState("Piura");
  const [simulado, setSimulado] = useState(false);

  const resultado = useMemo(() => {
    const perfil = PERFILES_ZONA[zona] || PERFILES_ZONA.Piura;
    const ratio = lluvia / perfil.umbralCriticoMm; // 1.0 = umbral crítico de la ciudad

    let nivel: RiskLevel = "verde";
    let etiqueta = "BAJO";
    if (ratio >= 1.8) {
      nivel = "rojo";
      etiqueta = "MUY ALTO";
    } else if (ratio >= 1.15) {
      nivel = "naranja";
      etiqueta = "ALTO";
    } else if (ratio >= 0.6) {
      nivel = "amarillo";
      etiqueta = "MODERADO";
    }

    const factorExposicion = Math.min(1, Math.pow(ratio / 2.2, 1.35));
    const poblacionAfectada = Math.max(
      400,
      Math.round((perfil.poblacionBase * factorExposicion) / 100) * 100
    );
    const infraestructura = Math.max(
      1,
      Math.round(perfil.infraestructuraBase * factorExposicion)
    );
    const rutasBloqueadas =
      ratio < 0.55 ? 0 : Math.max(1, Math.round(perfil.rutasVulnerables * factorExposicion));
    const albergues =
      nivel === "rojo"
        ? Math.max(3, Math.ceil(poblacionAfectada / 15000))
        : nivel === "naranja"
        ? Math.max(2, Math.ceil(poblacionAfectada / 22000))
        : nivel === "amarillo"
        ? 1
        : 0;

    let recomendacion = "";
    if (nivel === "rojo") {
      recomendacion = `Evacuación preventiva inmediata en ${perfil.sectoresCriticos}. Activar ${albergues} albergues temporales y restringir puentes críticos.`;
    } else if (nivel === "naranja") {
      recomendacion = `Desplegar motobombas y maquinaria en ${perfil.sectoresCriticos}. Preparar ${albergues} albergues y alertar a brigadas COER.`;
    } else if (nivel === "amarillo") {
      recomendacion = `Monitoreo reforzado de drenajes y quebradas en ${perfil.sectoresCriticos}. Mantener brigadas en alerta preventiva.`;
    } else {
      recomendacion = `Condiciones manejables para ${perfil.nombre} (${lluvia} mm < umbral crítico de ${perfil.umbralCriticoMm} mm). Continuar vigilancia rutinaria.`;
    }

    return {
      nivel,
      etiqueta,
      styles: getRiskStyles(nivel),
      poblacionAfectada,
      infraestructura,
      rutasBloqueadas,
      albergues,
      umbral: perfil.umbralCriticoMm,
      recomendacion,
    };
  }, [lluvia, zona]);

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader
        title="Simulador"
        subtitle="Escenarios hidrometeorológicos hipotéticos"
      />

      <main className="px-6 md:px-8 pb-8">
        <div className="bg-white rounded-3xl p-6 md:p-8 max-w-5xl">
          <h1 className="text-2xl font-bold mb-2">Simulador de Escenarios Hidrometeorológicos</h1>
          <p className="text-sm text-magic-muted mb-8">
            Ajusta la precipitación hipotética en 24h y la ciudad para estimar exposición, infraestructura comprometida y respuesta sugerida.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Controles */}
            <div className="space-y-6">
              <div>
                <label className="text-sm font-bold mb-2 block">Lluvia en 24 horas (mm)</label>
                <input
                  type="range"
                  min="10"
                  max="200"
                  step="5"
                  value={lluvia}
                  onChange={(e) => setLluvia(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-black"
                />
                <div className="flex justify-between text-xs text-magic-muted mt-2 font-medium">
                  <span>10 mm (Leve)</span>
                  <span className="text-black text-base font-bold">{lluvia} mm</span>
                  <span>200 mm (Extrema)</span>
                </div>
                <p className="text-[11px] text-magic-muted mt-1">
                  Umbral crítico estimado para {zona}: <strong>{resultado.umbral} mm / 24h</strong>
                </p>
              </div>

              <div>
                <label className="text-sm font-bold mb-2 block">Zona de Simulación</label>
                <LiquidSelect
                  fullWidth
                  icon="pin"
                  value={zona}
                  options={Object.keys(PERFILES_ZONA).map((ciudad) => ({
                    value: ciudad,
                    label: ciudad,
                  }))}
                  onChange={setZona}
                  ariaLabel="Zona de Simulación"
                />
              </div>

              <button
                type="button"
                onClick={() => setSimulado(true)}
                className="w-full bg-magic-text text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-black transition cursor-pointer"
              >
                <Play className="w-4 h-4" />{" "}
                {simulado ? "Escenario Activo (Actualiza en vivo)" : "Ejecutar Simulación"}
              </button>
            </div>

            {/* Resultados */}
            <div className="bg-gray-50 rounded-2xl p-6 flex flex-col justify-between">
              {simulado ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2">
                    <h3 className="font-bold text-lg">Resultados — {zona}</h3>
                    <span className="text-xs font-semibold text-magic-muted">{lluvia} mm</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">Nivel de Riesgo</span>
                    <span
                      className={`px-3 py-1 text-white text-xs font-bold rounded-full ${resultado.styles.bar}`}
                    >
                      {resultado.etiqueta}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">Población Expuesta</span>
                    <span className="font-bold text-lg">
                      ~{resultado.poblacionAfectada.toLocaleString("es-PE")} hab.
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">Infraestructura Crítica</span>
                    <span className="font-bold text-lg">{resultado.infraestructura} locales</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">Rutas en Riesgo</span>
                    <span className={`font-bold text-lg ${resultado.styles.text}`}>
                      {resultado.rutasBloqueadas} vías
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">Albergues Sugeridos</span>
                    <span className="font-bold text-lg">{resultado.albergues}</span>
                  </div>

                  <div className={`mt-4 p-3.5 rounded-xl flex gap-3 items-start ${resultado.styles.badge}`}>
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                    <p className="text-xs font-medium leading-relaxed">{resultado.recomendacion}</p>
                  </div>

                  <Link
                    href={`/protocolos?nivel=${resultado.nivel}`}
                    className="w-full mt-2 bg-white text-magic-text py-2.5 rounded-xl text-xs font-bold hover:bg-gray-100 transition flex items-center justify-center gap-2"
                  >
                    <ShieldAlert className="w-4 h-4" /> Abrir Protocolo de Alerta{" "}
                    {resultado.nivel.toUpperCase()}
                  </Link>
                </div>
              ) : (
                <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-magic-muted text-center">
                  <Droplets className="w-12 h-12 mb-4 opacity-50" />
                  <p className="text-sm font-medium">
                    Configura la lluvia y ciudad, luego presiona &quot;Ejecutar Simulación&quot;
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
