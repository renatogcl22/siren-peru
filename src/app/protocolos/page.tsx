"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ShieldAlert,
  CheckCircle2,
  Circle,
  Building2,
  Users,
} from "lucide-react";
import { getRiskStyles, normalizeRiskLevel, RiskLevel } from "@/lib/geoUtils";
import PageHeader from "@/components/PageHeader";

type ProtocoloInfo = {
  titulo: string;
  subtitulo: string;
  descripcion: string;
  autoridades: string[];
  poblacion: string[];
};

const PROTOCOLOS: Record<RiskLevel, ProtocoloInfo> = {
  rojo: {
    titulo: "Protocolo de Alerta Roja",
    subtitulo: "Emergencia Crítica · Inundaciones, Huaicos y Desbordes",
    descripcion:
      "Se activa cuando el índice IRIEN supera los 80 puntos, existen lluvias extremas confirmadas o múltiples reportes críticos validados. Las acciones deben ejecutarse en un plazo máximo de 2 horas.",
    autoridades: [
      "Activar sesión permanente del Centro de Operaciones de Emergencia (COER / COEL).",
      "Restringir el tránsito en puentes, badenes y vías con riesgo de colapso.",
      "Habilitar albergues temporales y ejecutar evacuación preventiva en zonas bajas.",
      "Desplegar motobombas y maquinaria pesada a puntos de desborde activos.",
      "Emitir reportes de situación (EDAN) cada 2 horas al INDECI.",
    ],
    poblacion: [
      "Evacuar inmediatamente hacia zonas altas o puntos de reunión oficiales.",
      "No cruzar ríos, quebradas activas ni calles inundadas a pie o en vehículo.",
      "Cortar la energía eléctrica y cerrar llaves de agua/gas antes de salir.",
      "Llevar únicamente la mochila de emergencia y documentos esenciales.",
      "Reportar incidentes urgentes mediante Reporta Lo Ya o canales oficiales.",
    ],
  },
  naranja: {
    titulo: "Protocolo de Alerta Naranja",
    subtitulo: "Riesgo Alto · Preparación Operativa y Respuesta Rápida",
    descripcion:
      "Se activa ante precipitaciones fuertes sostenidas, aumento acelerado de caudales o reportes ciudadanos validados en sectores vulnerables.",
    autoridades: [
      "Poner en alerta operativa a las brigadas de primera respuesta y serenazgo.",
      "Inspeccionar drenes pluviales, defensas ribereñas y puntos críticos históricos.",
      "Alistar kits de ayuda humanitaria, carpas y espacios de albergue temporal.",
      "Coordinar alertas tempranas con radios locales y municipalidades distritales.",
    ],
    poblacion: [
      "Revisar techos, canaletas y asegurar desagües en la vivienda.",
      "Identificar la ruta de evacuación más cercana hacia zonas elevadas.",
      "Tener lista la mochila de emergencia con agua, linterna y botiquín.",
      "Evitar estacionar o transitar cerca de cauces secos o quebradas.",
    ],
  },
  amarillo: {
    titulo: "Protocolo de Alerta Amarilla",
    subtitulo: "Vigilancia Preventiva · Anomalías Climáticas Moderadas",
    descripcion:
      "Se activa cuando existen avisos meteorológicos de lluvias moderadas o incremento gradual de la temperatura superficial del mar (ICEN).",
    autoridades: [
      "Reforzar el monitoreo de estaciones hidrometeorológicas y reportes ciudadanos.",
      "Ejecutar limpieza preventiva de alcantarillas, canales y quebradas.",
      "Actualizar el padrón de familias ubicadas en fajas marginales.",
    ],
    poblacion: [
      "Mantenerse informado a través de avisos oficiales de SENAMHI y COER.",
      "No arrojar residuos ni desmontes en drenajes o cauces de ríos.",
      "Acordar un plan familiar de comunicación ante emergencias.",
    ],
  },
  verde: {
    titulo: "Protocolo de Alerta Verde",
    subtitulo: "Condiciones Normales · Monitoreo Rutinario",
    descripcion:
      "Sin peligro inminente registrado. Se mantiene la vigilancia continua de indicadores oceánicos (NOAA / ENFEN) y capacitación preventiva.",
    autoridades: [
      "Mantener operativos los sistemas de comunicación y sensores locales.",
      "Realizar simulacros y campañas de difusión de Reporta Lo Ya.",
      "Auditar inventario de almacenes de defensa civil.",
    ],
    poblacion: [
      "Conocer los puntos de encuentro y zonas seguras de tu distrito.",
      "Verificar el buen estado de instalaciones eléctricas y techos.",
      "Guardar números de emergencia locales (115 INDECI, 116 Bomberos).",
    ],
  },
};

const NIVELES: { id: RiskLevel; nombre: string }[] = [
  { id: "rojo", nombre: "Alerta Roja" },
  { id: "naranja", nombre: "Alerta Naranja" },
  { id: "amarillo", nombre: "Alerta Amarilla" },
  { id: "verde", nombre: "Alerta Verde" },
];

function ProtocolosInner() {
  const searchParams = useSearchParams();
  const [nivelActivo, setNivelActivo] = useState<RiskLevel>("rojo");
  const [completados, setCompletados] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const param = searchParams.get("nivel");
    if (param) {
      setNivelActivo(normalizeRiskLevel(param));
    }
  }, [searchParams]);

  const protocolo = PROTOCOLOS[nivelActivo];

  const toggleItem = (key: string) => {
    setCompletados((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const doneAutoridades = protocolo.autoridades.filter(
    (_, i) => completados[`${nivelActivo}-a-${i}`]
  ).length;
  const donePoblacion = protocolo.poblacion.filter(
    (_, i) => completados[`${nivelActivo}-p-${i}`]
  ).length;
  const totalItems = protocolo.autoridades.length + protocolo.poblacion.length;
  const doneItems = doneAutoridades + donePoblacion;

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader
        title="Protocolos"
        subtitle="Guías de respuesta ante emergencias"
        actions={
          <div className="flex flex-wrap xl:flex-nowrap gap-1.5">
            {NIVELES.map((n) => {
              const s = getRiskStyles(n.id);
              const activo = nivelActivo === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setNivelActivo(n.id)}
                  style={{
                    backdropFilter: "blur(14px)",
                    WebkitBackdropFilter: "blur(14px)",
                  }}
                  className={`px-3.5 py-2 rounded-full text-[13px] tracking-[-0.01em] whitespace-nowrap flex items-center gap-1.5 transition cursor-pointer active:scale-[0.97] ${
                    activo
                      ? "bg-[#111111]/90 text-white font-medium"
                      : "bg-[#787880]/[0.12] hover:bg-[#787880]/[0.20] text-[#1C1C1E] font-normal"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full shrink-0 ${s.dot}`} />
                  {n.nombre}
                </button>
              );
            })}
          </div>
        }
      />

      <main className="px-6 md:px-8 pb-8 space-y-6">
        {/* Tarjeta resumen del protocolo (formato plano minimalista) */}
        <div className="bg-white rounded-[1.5rem] p-5 md:p-6 flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
            <ShieldAlert className="w-[18px] h-[18px] text-[#1C1C1E]" strokeWidth={1.6} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-medium text-magic-muted">{protocolo.subtitulo}</p>
              <span className="text-[11px] font-medium px-3 py-1 rounded-full bg-[#F5F5F7] text-[#1C1C1E]">
                Checklist · {doneItems}/{totalItems} verificados
              </span>
            </div>
            <h2 className="text-[18px] font-semibold text-black mt-0.5">{protocolo.titulo}</h2>
            <p className="text-[13px] text-gray-600 leading-relaxed mt-1.5">
              {protocolo.descripcion}
            </p>
          </div>
        </div>

        {/* Checklist por actor sin doble contenedor */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Autoridades Locales */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
                </div>
                <h3 className="font-semibold text-[15px] text-black">Para Autoridades Locales</h3>
              </div>
              <span className="text-[11px] font-medium text-magic-muted">
                {doneAutoridades}/{protocolo.autoridades.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {protocolo.autoridades.map((item, i) => {
                const key = `${nivelActivo}-a-${i}`;
                const checked = !!completados[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleItem(key)}
                    className={`w-full text-left flex items-start gap-3 p-4 rounded-2xl transition cursor-pointer ${
                      checked
                        ? "bg-white/60 text-gray-400 line-through"
                        : "bg-white hover:bg-white/85 text-[#1C1C1E]"
                    }`}
                  >
                    {checked ? (
                      <CheckCircle2
                        className="w-[18px] h-[18px] text-[#1C1C1E] shrink-0 mt-0.5"
                        strokeWidth={1.7}
                      />
                    ) : (
                      <Circle
                        className="w-[18px] h-[18px] text-gray-300 shrink-0 mt-0.5"
                        strokeWidth={1.6}
                      />
                    )}
                    <span className="text-[13.5px] leading-relaxed">{item}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Población */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
                  <Users className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
                </div>
                <h3 className="font-semibold text-[15px] text-black">Para la Población</h3>
              </div>
              <span className="text-[11px] font-medium text-magic-muted">
                {donePoblacion}/{protocolo.poblacion.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {protocolo.poblacion.map((item, i) => {
                const key = `${nivelActivo}-p-${i}`;
                const checked = !!completados[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleItem(key)}
                    className={`w-full text-left flex items-start gap-3 p-4 rounded-2xl transition cursor-pointer ${
                      checked
                        ? "bg-white/60 text-gray-400 line-through"
                        : "bg-white hover:bg-white/85 text-[#1C1C1E]"
                    }`}
                  >
                    {checked ? (
                      <CheckCircle2
                        className="w-[18px] h-[18px] text-[#1C1C1E] shrink-0 mt-0.5"
                        strokeWidth={1.7}
                      />
                    ) : (
                      <Circle
                        className="w-[18px] h-[18px] text-gray-300 shrink-0 mt-0.5"
                        strokeWidth={1.6}
                      />
                    )}
                    <span className="text-[13.5px] leading-relaxed">{item}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default function ProtocolosPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm text-magic-muted">Cargando protocolos...</div>}
    >
      <ProtocolosInner />
    </Suspense>
  );
}
