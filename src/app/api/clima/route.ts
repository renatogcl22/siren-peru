import { NextResponse } from "next/server";
import { icenReal, oniReal } from "@/lib/noaaData";

export const dynamic = "force-dynamic";

const MESES_ES = [
  "",
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const DIAS_ES = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export const CIUDADES_MONITOREADAS = [
  { id: 1, nombre: "Tumbes", lat: -3.5669, lng: -80.4515, umbral24h: 45 },
  { id: 2, nombre: "Piura", lat: -5.1945, lng: -80.6328, umbral24h: 45 },
  { id: 3, nombre: "Chiclayo", lat: -6.7714, lng: -79.8409, umbral24h: 35 },
  { id: 4, nombre: "Trujillo", lat: -8.1116, lng: -79.0288, umbral24h: 30 },
  { id: 5, nombre: "Chimbote", lat: -9.0745, lng: -78.5936, umbral24h: 30 },
  { id: 6, nombre: "Lima", lat: -12.0464, lng: -77.0428, umbral24h: 20 },
];

// Perfiles realistas diferenciados por ciudad solo como último respaldo si falla toda red
const FALLBACK_LLUVIA_CIUDAD: Record<string, number[]> = {
  Tumbes: [3.3, 21.5, 25.6, 4.7, 9.4, 3.6, 28.1],
  Piura: [12.7, 20.8, 17.5, 19.1, 15.7, 10.3, 20.6],
  Chiclayo: [1.7, 0.0, 2.9, 1.1, 4.6, 0.4, 20.1],
  Trujillo: [0.4, 0.0, 3.5, 2.2, 0.7, 0.1, 0.6],
  Chimbote: [0.4, 0.0, 0.1, 0.2, 0.1, 0.6, 1.1],
  Lima: [0.4, 0.4, 0.1, 0.0, 0.3, 0.0, 1.0],
};

type NoaaPoint = {
  mes: string;
  icen: number;
  oni: number;
};

type LluviaDia = {
  fecha: string;
  dia: string;
  mm: number;
};

type CiudadClima = {
  id: number;
  nombre: string;
  lat: number;
  lng: number;
  lluvia24h: number;
  lluvia7d: number;
  dias: LluviaDia[];
  scoreBase: number;
  color: "rojo" | "naranja" | "amarillo" | "verde";
  motivo: string;
};

// Caché en memoria de 30 minutos para evitar rate-limits en Render
const CACHE_TTL_MS = 30 * 60 * 1000;
let noaaCache: {
  ts: number;
  data: { serie: NoaaPoint[]; fuente: "en_vivo" | "respaldo"; ultimoPeriodo: string };
} | null = null;
let meteoCache: {
  ts: number;
  icen: number;
  data: { ciudades: CiudadClima[]; fuente: "en_vivo" | "respaldo" };
} | null = null;

function clasificarENSO(icen: number, oni: number) {
  const ref = Math.max(icen, oni);
  const minRef = Math.min(icen, oni);

  if (icen >= 1.7 || oni >= 1.5) {
    return {
      estado: "El Niño Fuerte",
      nivel: "rojo" as const,
      descripcion: `Anomalía cálida severa (ICEN ${icen > 0 ? "+" : ""}${icen}°C, ONI ${oni > 0 ? "+" : ""}${oni}°C). Alto potencial de lluvias intensas en la costa norte.`,
    };
  }
  if (icen >= 1.0 || oni >= 1.0) {
    return {
      estado: "El Niño Moderado",
      nivel: "naranja" as const,
      descripcion: `Condiciones cálidas activas (ICEN ${icen > 0 ? "+" : ""}${icen}°C, ONI ${oni > 0 ? "+" : ""}${oni}°C). Monitoreo intensivo en cuencas norteñas.`,
    };
  }
  if (ref >= 0.4) {
    return {
      estado: "El Niño Débil",
      nivel: "amarillo" as const,
      descripcion: `Ligero calentamiento del Pacífico (ICEN ${icen > 0 ? "+" : ""}${icen}°C, ONI ${oni > 0 ? "+" : ""}${oni}°C). Vigilancia preventiva.`,
    };
  }
  if (minRef <= -0.5) {
    return {
      estado: minRef <= -1.0 ? "La Niña Moderada" : "La Niña Débil",
      nivel: "verde" as const,
      descripcion: `Condiciones frías en el Pacífico (ICEN ${icen > 0 ? "+" : ""}${icen}°C, ONI ${oni > 0 ? "+" : ""}${oni}°C). Vigilar posible déficit hídrico en sierra sur.`,
    };
  }
  return {
    estado: "Condición Neutra",
    nivel: "verde" as const,
    descripcion: `Temperatura del mar dentro del rango normal (ICEN ${icen > 0 ? "+" : ""}${icen}°C, ONI ${oni > 0 ? "+" : ""}${oni}°C).`,
  };
}

function buildCiudadClima(
  ciudad: (typeof CIUDADES_MONITOREADAS)[number],
  dias: LluviaDia[],
  icenActual: number
): CiudadClima {
  const lluvia24h = dias.length ? dias[dias.length - 1].mm : 0;
  const lluvia7d = Number(dias.reduce((acc, item) => acc + item.mm, 0).toFixed(1));

  const scoreLluvia24h = Math.min(45, (lluvia24h / ciudad.umbral24h) * 45);
  const scoreLluvia7d = Math.min(35, (lluvia7d / (ciudad.umbral24h * 3)) * 35);
  const scoreIcen = icenActual > 0 ? Math.min(20, icenActual * 10) : 0;
  const scoreBase = Math.min(100, Math.round(scoreLluvia24h + scoreLluvia7d + scoreIcen));

  const color: "rojo" | "naranja" | "amarillo" | "verde" =
    scoreBase >= 75
      ? "rojo"
      : scoreBase >= 50
      ? "naranja"
      : scoreBase >= 25
      ? "amarillo"
      : "verde";

  let motivo = `Acumulado 7d: ${lluvia7d} mm (${lluvia24h} mm hoy)`;
  if (lluvia24h >= ciudad.umbral24h) {
    motivo = `Lluvia intensa hoy (${lluvia24h} mm) · 7d: ${lluvia7d} mm`;
  } else if (lluvia7d >= ciudad.umbral24h * 2) {
    motivo = `Suelos saturados (${lluvia7d} mm en 7 días)`;
  } else if (lluvia7d < 2) {
    motivo = `Sin lluvias significativas (${lluvia7d} mm en 7 días)`;
  }

  return {
    id: ciudad.id,
    nombre: ciudad.nombre,
    lat: ciudad.lat,
    lng: ciudad.lng,
    lluvia24h,
    lluvia7d,
    dias,
    scoreBase,
    color,
    motivo,
  };
}

async function fetchNoaaEnVivo(): Promise<{
  serie: NoaaPoint[];
  fuente: "en_vivo" | "respaldo";
  ultimoPeriodo: string;
}> {
  if (noaaCache && Date.now() - noaaCache.ts < CACHE_TTL_MS && noaaCache.data.fuente === "en_vivo") {
    return noaaCache.data;
  }

  try {
    const res = await fetch(
      "https://www.cpc.ncep.noaa.gov/data/indices/ersst5.nino.mth.91-20.ascii",
      {
        cache: "no-store",
        headers: { "User-Agent": "SIREN-Peru/1.0" },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!res.ok) throw new Error(`NOAA status ${res.status}`);
    const text = await res.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^\d{4}\s+\d+/.test(l));

    if (lines.length < 8) throw new Error("Datos NOAA insuficientes");

    const parsed = lines.map((line) => {
      const cols = line.split(/\s+/);
      return {
        yr: Number(cols[0]),
        mon: Number(cols[1]),
        nino12Anom: Number(cols[3]),
        nino34Anom: Number(cols[9]),
      };
    });

    const ultimos = parsed.slice(-8);
    const serie: NoaaPoint[] = [];
    for (let i = 2; i < ultimos.length; i++) {
      const window3 = [ultimos[i - 2], ultimos[i - 1], ultimos[i]];
      const icen = Number(
        (window3.reduce((s, x) => s + x.nino12Anom, 0) / 3).toFixed(2)
      );
      const oni = Number(
        (window3.reduce((s, x) => s + x.nino34Anom, 0) / 3).toFixed(2)
      );
      const curr = ultimos[i];
      serie.push({
        mes: `${MESES_ES[curr.mon] || curr.mon} ${String(curr.yr).slice(-2)}`,
        icen,
        oni,
      });
    }

    const ultimo = serie[serie.length - 1];
    const data = {
      serie,
      fuente: "en_vivo" as const,
      ultimoPeriodo: ultimo?.mes || "Actual",
    };
    noaaCache = { ts: Date.now(), data };
    return data;
  } catch {
    if (noaaCache) return noaaCache.data;
    const fallbackSerie = oniReal.map((item, idx) => ({
      mes: item.mes,
      icen: icenReal[idx]?.valor ?? 0,
      oni: item.valor,
    }));
    return {
      serie: fallbackSerie,
      fuente: "respaldo",
      ultimoPeriodo: "Oct 25 (respaldo)",
    };
  }
}

async function fetchOpenMeteoEnVivo(icenActual: number): Promise<{
  ciudades: CiudadClima[];
  fuente: "en_vivo" | "respaldo";
}> {
  if (
    meteoCache &&
    Date.now() - meteoCache.ts < CACHE_TTL_MS &&
    meteoCache.data.fuente === "en_vivo"
  ) {
    return meteoCache.data;
  }

  try {
    const lats = CIUDADES_MONITOREADAS.map((c) => c.lat).join(",");
    const lngs = CIUDADES_MONITOREADAS.map((c) => c.lng).join(",");
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&daily=precipitation_sum&past_days=6&forecast_days=1&timezone=America/Lima`;

    const res = await fetch(url, {
      cache: "no-store",
      headers: { "User-Agent": "SIREN-Peru/1.0" },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new Error(`Open-Meteo status ${res.status}`);
    const json = await res.json();
    const list = Array.isArray(json) ? json : [json];

    const ciudades: CiudadClima[] = CIUDADES_MONITOREADAS.map((ciudad, idx) => {
      const entry = list[idx];
      const times: string[] = entry?.daily?.time || [];
      const sums: number[] = entry?.daily?.precipitation_sum || [];

      const dias: LluviaDia[] = times.map((fechaStr, i) => {
        const d = new Date(`${fechaStr}T12:00:00`);
        const dia = DIAS_ES[d.getDay()] || fechaStr.slice(5);
        return {
          fecha: fechaStr,
          dia,
          mm: Number((sums[i] ?? 0).toFixed(1)),
        };
      });

      return buildCiudadClima(ciudad, dias, icenActual);
    });

    const data = { ciudades, fuente: "en_vivo" as const };
    meteoCache = { ts: Date.now(), icen: icenActual, data };
    return data;
  } catch {
    if (meteoCache) return meteoCache.data;

    // Último respaldo con días reales de la última semana y valores diferenciados por ciudad
    const hoy = new Date();
    const fechas = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(hoy);
      d.setDate(hoy.getDate() - (6 - i));
      return {
        fecha: d.toISOString().slice(0, 10),
        dia: DIAS_ES[d.getDay()],
      };
    });

    return {
      fuente: "respaldo",
      ciudades: CIUDADES_MONITOREADAS.map((c) => {
        const valores = FALLBACK_LLUVIA_CIUDAD[c.nombre] || [1, 2, 3, 2, 1, 0.5, 1];
        const dias: LluviaDia[] = fechas.map((f, i) => ({
          fecha: f.fecha,
          dia: f.dia,
          mm: valores[i] ?? 0,
        }));
        return buildCiudadClima(c, dias, icenActual);
      }),
    };
  }
}

export async function GET() {
  const noaa = await fetchNoaaEnVivo();
  const ultimoNoaa = noaa.serie[noaa.serie.length - 1] || { mes: "Actual", icen: 0, oni: 0 };
  const meteo = await fetchOpenMeteoEnVivo(ultimoNoaa.icen);

  const enso = clasificarENSO(ultimoNoaa.icen, ultimoNoaa.oni);

  const ciudadMasLluviosa = [...meteo.ciudades].sort(
    (a, b) => b.lluvia24h - a.lluvia24h
  )[0];

  return NextResponse.json({
    actualizadoEn: new Date().toISOString(),
    fuenteNoaa: noaa.fuente,
    fuenteLluvia: meteo.fuente,
    ultimoPeriodoNoaa: noaa.ultimoPeriodo,
    icenActual: ultimoNoaa.icen,
    oniActual: ultimoNoaa.oni,
    enso,
    serieNoaa: noaa.serie,
    ciudades: meteo.ciudades,
    lluvia24hMax: {
      mm: ciudadMasLluviosa?.lluvia24h ?? 0,
      ciudad: ciudadMasLluviosa?.nombre ?? "Piura",
    },
  });
}
