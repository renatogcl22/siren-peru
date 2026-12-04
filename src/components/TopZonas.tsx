"use client";

import { ChevronRight, Compass } from "lucide-react";
import { getRiskStyles } from "@/lib/geoUtils";

export type ZonaCriticaItem = {
  id: number;
  nombre: string;
  score: number;
  color: string;
  motivo: string;
  lat?: number;
  lng?: number;
};

export default function TopZonas({
  zonas,
  onSelectZona,
}: {
  zonas: ZonaCriticaItem[];
  onSelectZona?: (zona: ZonaCriticaItem) => void;
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Encabezado limpio directo sobre el fondo (sin doble contenedor) */}
      <div className="flex items-center justify-between px-1 pb-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="font-semibold text-[15px] text-black leading-tight">Zonas Críticas</h3>
            <p className="text-[11px] text-magic-muted">Índice IRIEN · lluvia, ICEN y reportes</p>
          </div>
        </div>
      </div>

      {/* Tarjetas individuales planas estilo Notificaciones */}
      <div className="flex-1 flex flex-col gap-2.5 overflow-y-auto pr-0.5">
        {zonas.length === 0 ? (
          <div className="bg-white rounded-2xl p-5 text-xs text-magic-muted">
            Calculando índice de zonas...
          </div>
        ) : (
          zonas.map((zona, idx) => {
            const styles = getRiskStyles(zona.color);
            return (
              <button
                key={zona.id}
                type="button"
                onClick={() => onSelectZona?.(zona)}
                className="w-full text-left bg-white hover:bg-white/85 rounded-2xl p-3.5 transition group flex items-start gap-3 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-[#F5F5F7] flex items-center justify-center text-xs font-semibold text-[#1C1C1E] shrink-0 mt-0.5">
                  {idx + 1}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[14px] text-black truncate">
                      {zona.nombre}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#F5F5F7] text-[#1C1C1E] tabular-nums">
                        {zona.score}/100
                      </span>
                      <ChevronRight
                        className="w-3.5 h-3.5 text-gray-400 group-hover:translate-x-0.5 transition-transform"
                        strokeWidth={1.75}
                      />
                    </div>
                  </div>

                  <div className="w-full bg-[#F5F5F7] rounded-full h-1.5 overflow-hidden mt-2">
                    <div
                      className={`${styles.bar} h-1.5 rounded-full transition-all duration-500`}
                      style={{ width: `${Math.max(4, Math.min(100, zona.score))}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-magic-muted mt-1.5 truncate">{zona.motivo}</p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
