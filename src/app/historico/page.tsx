"use client";

import { useState } from "react";
import {
  Calendar,
  Droplets,
  Users,
  ChevronRight,
  MapPin,
  Thermometer,
  Waves,
  CloudRain,
  Activity,
  Sun,
  X,
  CheckCircle2,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";

type EventoHistorico = {
  id: number;
  nombre: string;
  anio: string;
  tipo: string;
  impacto: string;
  afectados: string;
  lluvia: string;
  icenPico: string;
  regiones: string;
  detalles: string;
  lecciones: string[];
  icono: "waves" | "rain" | "activity" | "sun";
};

const eventosHistoricos: EventoHistorico[] = [
  {
    id: 1,
    nombre: "El Niño Costero 2017",
    anio: "2017",
    tipo: "Fenómeno El Niño Costero",
    impacto: "Muy Alto",
    afectados: "1.5M+ personas",
    lluvia: "290 mm (Piura)",
    icenPico: "+2.6 °C (Niño 1+2)",
    regiones: "Piura, Lambayeque, La Libertad, Tumbes, Áncash, Lima",
    detalles:
      "Calentamiento abrupto y focalizado frente a la costa norte provocó inundaciones masivas, activación de quebradas y colapso de puentes y viviendas.",
    lecciones: [
      "Monitorear el ICEN (Niño 1+2) de forma independiente al ONI global.",
      "Evitar asentamientos en cauces secos de quebradas como San Ildefonso.",
      "Necesidad de validación rápida de reportes ciudadanos georreferenciados.",
    ],
    icono: "waves",
  },
  {
    id: 2,
    nombre: "El Niño 1997-1998",
    anio: "1997-1998",
    tipo: "Mega El Niño Global",
    impacto: "Muy Alto",
    afectados: "800K+ personas",
    lluvia: "350 mm (Tumbes)",
    icenPico: "+3.9 °C (Extraordinario)",
    regiones: "Tumbes, Piura, Lambayeque, La Libertad, Ica",
    detalles:
      "Uno de los eventos más intensos registrados en el siglo XX. Destruyó puentes estratégicos en Piura e inundó gran parte de la ciudad de Ica.",
    lecciones: [
      "Reforzar defensas ribereñas y obras de drenaje antes del inicio del verano.",
      "Descentralizar almacenes de emergencia regionales.",
    ],
    icono: "rain",
  },
  {
    id: 3,
    nombre: "El Niño 2015-2016",
    anio: "2015-2016",
    tipo: "Fenómeno El Niño",
    impacto: "Moderado",
    afectados: "400K+ personas",
    lluvia: "180 mm (Piura)",
    icenPico: "+2.1 °C (Pacífico Central)",
    regiones: "Piura, Tumbes, Sierra Norte y Sur",
    detalles:
      "Fuerte calentamiento en el Pacífico Central (ONI) pero con menor impacto costero extremo que 1997-98; generó lluvias focalizadas en norte y déficit en el altiplano.",
    lecciones: [
      "Un ONI alto no siempre produce el mismo patrón de lluvia que un Niño Costero.",
      "Articular alertas diferenciadas entre costa norte y sierra sur.",
    ],
    icono: "activity",
  },
  {
    id: 4,
    nombre: "Sequía y déficit hídrico",
    anio: "2022-2023",
    tipo: "Sequía / La Niña",
    impacto: "Alto",
    afectados: "Población rural",
    lluvia: "< 50 mm (Sur)",
    icenPico: "-1.0 °C (La Niña)",
    regiones: "Puno, Cusco, Apurímac, Arequipa, Ayacucho",
    detalles:
      "Ausencia prolongada de lluvias en la sierra sur asociada a condiciones frías de La Niña, afectando severamente la agricultura familiar y reservas de agua.",
    lecciones: [
      "Los valores negativos de ONI/ICEN también implican riesgos críticos (sequía y heladas).",
      "Incluir seguimiento de déficit hídrico además de inundaciones.",
    ],
    icono: "sun",
  },
];

function EventIcon({ tipo }: { tipo: EventoHistorico["icono"] }) {
  const cls = "w-[18px] h-[18px] text-[#1C1C1E]";
  if (tipo === "waves") return <Waves className={cls} strokeWidth={1.6} />;
  if (tipo === "rain") return <CloudRain className={cls} strokeWidth={1.6} />;
  if (tipo === "sun") return <Sun className={cls} strokeWidth={1.6} />;
  return <Activity className={cls} strokeWidth={1.6} />;
}

export default function HistoricoPage() {
  const [eventoActivo, setEventoActivo] = useState<EventoHistorico | null>(null);

  return (
    <div className="h-full overflow-y-auto">
      <PageHeader
        title="Histórico"
        subtitle="Registro de eventos pasados de El Niño y La Niña"
      />

      <main className="px-6 md:px-8 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {eventosHistoricos.map((evento) => (
            <button
              key={evento.id}
              type="button"
              onClick={() => setEventoActivo(evento)}
              className="text-left p-5 md:p-6 rounded-[1.5rem] bg-white hover:bg-white/85 transition group flex items-start gap-3.5 cursor-pointer"
            >
              {/* Ícono circular neutro */}
              <div className="w-10 h-10 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
                <EventIcon tipo={evento.icono} />
              </div>

              {/* Contenido */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-medium text-magic-muted truncate">
                    {evento.anio} · {evento.tipo}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-[#F5F5F7] text-gray-600">
                      {evento.impacto}
                    </span>
                    <ChevronRight
                      className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform"
                      strokeWidth={1.75}
                    />
                  </div>
                </div>

                <h2 className="text-[15px] font-semibold text-black mt-0.5 truncate">
                  {evento.nombre}
                </h2>

                <p className="text-[12.5px] text-gray-600 leading-relaxed mt-1.5 line-clamp-2">
                  {evento.detalles}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-[11px] text-gray-500">
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.6} />
                    {evento.lluvia}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-gray-400" strokeWidth={1.6} />
                    {evento.afectados}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </main>

      {/* Panel flotante de detalle (mismo formato plano minimalista de Notificaciones) */}
      {eventoActivo && (
        <div
          className="fixed inset-0 z-[90] flex justify-end p-3 md:p-4 bg-black/15 backdrop-blur-md"
          onClick={() => setEventoActivo(null)}
        >
          <aside
            className="w-full max-w-[420px] h-full bg-white rounded-[2rem] p-5 md:p-6 flex flex-col text-magic-text overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-4 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0">
                  <EventIcon tipo={eventoActivo.icono} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-[16px] tracking-tight text-black truncate">
                    {eventoActivo.nombre}
                  </h3>
                  <p className="text-[11px] text-magic-muted flex items-center gap-1">
                    <Calendar className="w-3 h-3" strokeWidth={1.6} />
                    {eventoActivo.anio} · Impacto {eventoActivo.impacto}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEventoActivo(null)}
                aria-label="Cerrar detalle"
                className="w-9 h-9 rounded-full bg-[#F5F5F7] hover:bg-gray-200/80 flex items-center justify-center text-[#1C1C1E] transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-0.5">
              <div className="p-4 rounded-2xl bg-[#F5F5F7]">
                <p className="text-[11px] font-medium text-magic-muted mb-1">Resumen del evento</p>
                <p className="text-[13px] text-gray-700 leading-relaxed">{eventoActivo.detalles}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#F5F5F7]">
                  <p className="text-[11px] font-medium text-magic-muted flex items-center gap-1 mb-1">
                    <Thermometer className="w-3.5 h-3.5 text-gray-500" strokeWidth={1.6} /> Pico Oceánico
                  </p>
                  <p className="text-[13px] font-semibold text-black">{eventoActivo.icenPico}</p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F5F5F7]">
                  <p className="text-[11px] font-medium text-magic-muted flex items-center gap-1 mb-1">
                    <Droplets className="w-3.5 h-3.5 text-gray-500" strokeWidth={1.6} /> Lluvia Máx.
                  </p>
                  <p className="text-[13px] font-semibold text-black">{eventoActivo.lluvia}</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F7]">
                <p className="text-[11px] font-medium text-magic-muted flex items-center gap-1 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-500" strokeWidth={1.6} /> Regiones Afectadas
                </p>
                <p className="text-[13px] font-medium text-gray-800">{eventoActivo.regiones}</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F5F7] space-y-2.5">
                <p className="text-[11px] font-medium text-magic-muted">
                  Lecciones aprendidas para el COER
                </p>
                <ul className="space-y-2">
                  {eventoActivo.lecciones.map((l, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-[12.5px] text-gray-700">
                      <CheckCircle2
                        className="w-4 h-4 text-[#1C1C1E] shrink-0 mt-0.5"
                        strokeWidth={1.6}
                      />
                      <span>{l}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
