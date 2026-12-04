"use client";

import { useState } from "react";
import { Activity, CloudRain } from "lucide-react";
import LiquidSelect from "./LiquidSelect";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  ReferenceLine,
} from "recharts";

export type NoaaSeriesItem = {
  mes: string;
  icen: number;
  oni: number;
};

export type CiudadLluvia = {
  id: number;
  nombre: string;
  lluvia24h: number;
  lluvia7d: number;
  dias: { fecha: string; dia: string; mm: number }[];
};

export default function ChartsSection({
  serieNoaa,
  ciudades,
  fuenteNoaa,
  fuenteLluvia,
  cargando,
}: {
  serieNoaa: NoaaSeriesItem[];
  ciudades: CiudadLluvia[];
  fuenteNoaa: "en_vivo" | "respaldo";
  fuenteLluvia: "en_vivo" | "respaldo";
  cargando?: boolean;
}) {
  const [ciudadSeleccionada, setCiudadSeleccionada] = useState("Piura");

  const ciudadActiva =
    ciudades.find((c) => c.nombre === ciudadSeleccionada) || ciudades[0];
  const dataLluvia = ciudadActiva?.dias || [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Gráfico 1: ICEN y ONI Reales */}
      <div className="bg-white rounded-[1.5rem] p-5 md:p-6 h-[340px] flex flex-col">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <Activity className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div>
              <h3 className="font-semibold text-[15px] text-black leading-tight">
                Evolución ICEN / ONI (NOAA)
              </h3>
              <p className="text-[11.5px] text-magic-muted mt-0.5">
                Anomalía térmica oceánica (°C) · media móvil 3 meses
              </p>
            </div>
          </div>
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#F5F5F7] text-gray-600 inline-flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                fuenteNoaa === "en_vivo" ? "bg-[#10B981]" : "bg-gray-400"
              }`}
            />
            {cargando ? "Cargando..." : fuenteNoaa === "en_vivo" ? "En vivo NOAA" : "Respaldo"}
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px] font-medium text-gray-600 mb-2 pl-1">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#EF4444]" /> ICEN (Niño 1+2)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#111111]" /> ONI (Niño 3.4)
          </span>
        </div>

        <div className="flex-1 w-full min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={serieNoaa} margin={{ top: 5, right: 10, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
              <XAxis
                dataKey="mes"
                tick={{ fontSize: 11, fill: "#8E8E93" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#8E8E93" }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine y={0} stroke="rgba(0,0,0,0.15)" strokeDasharray="4 4" />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "none",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
                }}
                itemStyle={{ fontSize: "12px" }}
              />
              <Line
                type="monotone"
                dataKey="icen"
                name="ICEN (°C)"
                stroke="#EF4444"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                activeDot={{ r: 5.5 }}
              />
              <Line
                type="monotone"
                dataKey="oni"
                name="ONI (°C)"
                stroke="#111111"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Gráfico 2: Precipitación Real 7 días (Open-Meteo) */}
      <div className="bg-white rounded-[1.5rem] p-5 md:p-6 h-[340px] flex flex-col relative">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4 relative z-30">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
              <CloudRain className="w-4 h-4 text-[#1C1C1E]" strokeWidth={1.6} />
            </div>
            <div>
              <h3 className="font-semibold text-[15px] text-black leading-tight">
                Precipitación Diaria (Últimos 7 días)
              </h3>
              <p className="text-[11.5px] text-magic-muted mt-0.5">
                Total 7d en {ciudadActiva?.nombre || "Piura"}:{" "}
                <strong className="font-semibold text-gray-700">
                  {ciudadActiva?.lluvia7d ?? 0} mm
                </strong>{" "}
                · {fuenteLluvia === "en_vivo" ? "Open-Meteo en vivo" : "Respaldo"}
              </p>
            </div>
          </div>
          {ciudades.length > 0 && (
            <LiquidSelect
              value={ciudadActiva?.nombre || ciudadSeleccionada}
              options={ciudades.map((c) => ({ value: c.nombre, label: c.nombre }))}
              onChange={setCiudadSeleccionada}
              ariaLabel="Seleccionar ciudad para precipitación"
            />
          )}
        </div>

        <div className="flex-1 w-full min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              key={ciudadActiva?.nombre || ciudadSeleccionada}
              data={dataLluvia}
              margin={{ top: 5, right: 10, left: -18, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
              <XAxis
                dataKey="dia"
                tick={{ fontSize: 11, fill: "#8E8E93" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#8E8E93" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(0,0,0,0.04)" }}
                contentStyle={{
                  borderRadius: "12px",
                  border: "none",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
                }}
              />
              <Bar
                dataKey="mm"
                name="Lluvia (mm)"
                fill="#111111"
                radius={[8, 8, 0, 0]}
                maxBarSize={38}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
