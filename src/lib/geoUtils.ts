export type RiskLevel = "rojo" | "naranja" | "amarillo" | "verde";

export type RiskStyleSet = {
  dot: string;
  bar: string;
  text: string;
  badge: string;
  label: string;
};

const RISK_STYLE_MAP: Record<RiskLevel, RiskStyleSet> = {
  rojo: {
    dot: "bg-[#EF4444]",
    bar: "bg-[#EF4444]",
    text: "text-[#EF4444]",
    badge: "bg-red-50 text-[#EF4444]",
    label: "MUY ALTO",
  },
  naranja: {
    dot: "bg-[#F97316]",
    bar: "bg-[#F97316]",
    text: "text-[#F97316]",
    badge: "bg-orange-50 text-[#F97316]",
    label: "ALTO",
  },
  amarillo: {
    dot: "bg-[#F59E0B]",
    bar: "bg-[#F59E0B]",
    text: "text-[#F59E0B]",
    badge: "bg-amber-50 text-[#D97706]",
    label: "MODERADO",
  },
  verde: {
    dot: "bg-[#10B981]",
    bar: "bg-[#10B981]",
    text: "text-[#10B981]",
    badge: "bg-emerald-50 text-[#059669]",
    label: "BAJO",
  },
};

export function normalizeRiskLevel(value?: string): RiskLevel {
  const v = (value || "").toLowerCase();
  if (v === "rojo" || v === "red" || v.includes("muy alto") || v.includes("alta")) return "rojo";
  if (v === "naranja" || v === "orange" || v.includes("alto") || v.includes("media")) return "naranja";
  if (v === "amarillo" || v === "yellow" || v.includes("moderado")) return "amarillo";
  return "verde";
}

export function getRiskStyles(value?: string): RiskStyleSet {
  return RISK_STYLE_MAP[normalizeRiskLevel(value)];
}

export type GeoJsonFeature = {
  type: "Feature";
  properties: {
    IDDIST?: string;
    NOMBDIST?: string;
    NOMBPROV?: string;
    NOMBDEP?: string;
    NOM_CAP?: string;
    AREA_MINAM?: number;
    [key: string]: unknown;
  } | null;
  geometry:
    | {
        type: "Polygon";
        coordinates: number[][][];
      }
    | {
        type: "MultiPolygon";
        coordinates: number[][][][];
      };
};

export type BBox = [[number, number], [number, number]];

export type TerritorialEntry = {
  id: string;
  tipo: "region" | "provincia" | "distrito";
  nombre: string;
  subtitulo: string;
  capital?: string;
  isCapitalCity: boolean;
  normNombre: string;
  normCapital: string;
  normFull: string;
  matchDep: string;
  matchProv?: string;
  matchDist?: string;
  lat: number;
  lng: number;
  bounds: BBox;
};

export function normalizeText(text?: string): string {
  if (!text) return "";
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function forEachCoord(feature: GeoJsonFeature, cb: (lng: number, lat: number) => void) {
  if (!feature?.geometry) return;
  if (feature.geometry.type === "Polygon") {
    for (const ring of feature.geometry.coordinates) {
      for (const coord of ring) cb(coord[0], coord[1]);
    }
  } else if (feature.geometry.type === "MultiPolygon") {
    for (const poly of feature.geometry.coordinates) {
      for (const ring of poly) {
        for (const coord of ring) cb(coord[0], coord[1]);
      }
    }
  }
}

export function getFeatureBounds(feature: GeoJsonFeature): BBox | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  forEachCoord(feature, (lng, lat) => {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  });

  if (!Number.isFinite(minLng)) return null;
  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

function mergeBounds(a: BBox | null, b: BBox): BBox {
  if (!a) return b;
  return [
    [Math.min(a[0][0], b[0][0]), Math.min(a[0][1], b[0][1])],
    [Math.max(a[1][0], b[1][0]), Math.max(a[1][1], b[1][1])],
  ];
}

function boundsCenter(bounds: BBox): [number, number] {
  return [(bounds[0][1] + bounds[1][1]) / 2, (bounds[0][0] + bounds[1][0]) / 2];
}

export function buildTerritorialSearchIndex(features: GeoJsonFeature[]): TerritorialEntry[] {
  const regions = new Map<string, { raw: string; bounds: BBox }>();
  const provinces = new Map<string, { rawDep: string; rawProv: string; bounds: BBox }>();
  const districts: TerritorialEntry[] = [];

  for (const f of features) {
    const props = f.properties;
    if (!props) continue;

    const rawDep = (props.NOMBDEP || "").trim();
    const rawProv = (props.NOMBPROV || "").trim();
    const rawDist = (props.NOMBDIST || "").trim();
    const rawCap = (props.NOM_CAP || "").trim();
    const bounds = getFeatureBounds(f);
    if (!bounds) continue;

    if (rawDep) {
      const depKey = normalizeText(rawDep);
      const existing = regions.get(depKey);
      regions.set(depKey, {
        raw: rawDep,
        bounds: mergeBounds(existing?.bounds || null, bounds),
      });
    }

    if (rawDep && rawProv) {
      const provKey = `${normalizeText(rawDep)}|${normalizeText(rawProv)}`;
      const existing = provinces.get(provKey);
      provinces.set(provKey, {
        rawDep,
        rawProv,
        bounds: mergeBounds(existing?.bounds || null, bounds),
      });
    }

    if (rawDist) {
      const [lat, lng] = boundsCenter(bounds);
      const nombre = formatTitleCase(rawDist);
      const provLabel = formatTitleCase(rawProv);
      const depLabel = formatTitleCase(rawDep);
      const capLabel = rawCap ? formatTitleCase(rawCap) : undefined;
      const normDist = normalizeText(rawDist);
      const normProv = normalizeText(rawProv);
      const normDep = normalizeText(rawDep);
      const normCap = normalizeText(rawCap);
      const isCapitalCity =
        normDist === normProv ||
        normDist === normDep ||
        (normCap.length > 0 && (normCap === normProv || normCap === normDep));

      districts.push({
        id: `dist-${props.IDDIST || `${normDep}-${normProv}-${normDist}`}`,
        tipo: "distrito",
        nombre,
        subtitulo: `${provLabel}, ${depLabel}`,
        capital: capLabel && normCap !== normDist ? capLabel : undefined,
        isCapitalCity,
        normNombre: normDist,
        normCapital: normCap,
        normFull: `${normDist} ${normCap} ${normProv} ${normDep}`.trim(),
        matchDep: rawDep,
        matchProv: rawProv,
        matchDist: rawDist,
        lat,
        lng,
        bounds,
      });
    }
  }

  const entries: TerritorialEntry[] = [];

  for (const [depKey, info] of regions.entries()) {
    const [lat, lng] = boundsCenter(info.bounds);
    const nombre = formatTitleCase(info.raw);
    entries.push({
      id: `reg-${depKey}`,
      tipo: "region",
      nombre,
      subtitulo: "Región / Departamento del Perú",
      isCapitalCity: false,
      normNombre: depKey,
      normCapital: "",
      normFull: depKey,
      matchDep: info.raw,
      lat,
      lng,
      bounds: info.bounds,
    });
  }

  for (const [provKey, info] of provinces.entries()) {
    const [lat, lng] = boundsCenter(info.bounds);
    const nombre = formatTitleCase(info.rawProv);
    const depLabel = formatTitleCase(info.rawDep);
    const normProv = normalizeText(info.rawProv);
    const normDep = normalizeText(info.rawDep);
    entries.push({
      id: `prov-${provKey}`,
      tipo: "provincia",
      nombre,
      subtitulo: `Provincia — Región ${depLabel}`,
      isCapitalCity: normProv === normDep,
      normNombre: normProv,
      normCapital: "",
      normFull: `${normProv} ${normDep}`.trim(),
      matchDep: info.rawDep,
      matchProv: info.rawProv,
      lat,
      lng,
      bounds: info.bounds,
    });
  }

  return [...entries, ...districts];
}

export function searchTerritorialIndex(
  index: TerritorialEntry[],
  rawQuery: string,
  filtroActivo: string,
  limit = 8
): TerritorialEntry[] {
  const q = normalizeText(rawQuery);
  if (!q) return [];

  const scored: { entry: TerritorialEntry; score: number }[] = [];

  for (const entry of index) {
    if (filtroActivo !== "todos" && entry.tipo !== filtroActivo) continue;

    let score = 0;

    if (entry.normNombre === q) {
      score += 1000;
    } else if (entry.normCapital && entry.normCapital === q) {
      score += 950;
    } else if (entry.normNombre.startsWith(q)) {
      score += 550;
    } else if (entry.normCapital && entry.normCapital.startsWith(q)) {
      score += 500;
    } else if (entry.normNombre.split(" ").some((w) => w.startsWith(q))) {
      score += 320;
    } else if (entry.normNombre.includes(q)) {
      score += 200;
    } else if (entry.normCapital && entry.normCapital.includes(q)) {
      score += 180;
    } else if (filtroActivo === "todos" && entry.normFull.includes(q)) {
      score += 60;
    } else {
      continue;
    }

    // Prioridad intuitiva al buscar en "Todos":
    // Si buscas "Lima", "Piura", "Trujillo" o "Arequipa", la ciudad/provincia capital va primero.
    if (entry.tipo === "distrito" && entry.isCapitalCity) score += 90;
    else if (entry.tipo === "provincia") score += entry.isCapitalCity ? 75 : 55;
    else if (entry.tipo === "region") score += 65;
    else score += 20;

    // Preferir nombres más cortos ante empate (evita que "Limabamba" gane a "Lima")
    score -= Math.min(30, entry.normNombre.length * 0.5);

    scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.entry);
}

function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygon(lng: number, lat: number, rings: number[][][]): boolean {
  if (!rings.length || !pointInRing(lng, lat, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) {
    if (pointInRing(lng, lat, rings[i])) return false;
  }
  return true;
}

export function findDistrictAtPoint(
  lng: number,
  lat: number,
  features: GeoJsonFeature[]
): GeoJsonFeature | null {
  for (const feature of features) {
    if (!feature?.geometry) continue;
    if (feature.geometry.type === "Polygon") {
      if (pointInPolygon(lng, lat, feature.geometry.coordinates)) {
        return feature;
      }
    } else if (feature.geometry.type === "MultiPolygon") {
      for (const poly of feature.geometry.coordinates) {
        if (pointInPolygon(lng, lat, poly)) {
          return feature;
        }
      }
    }
  }
  return null;
}

export function getFeatureCenter(feature: GeoJsonFeature): [number, number] | null {
  const bounds = getFeatureBounds(feature);
  return bounds ? boundsCenter(bounds) : null;
}

export function formatTitleCase(text?: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .split(" ")
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

export function formatDatePE(iso?: string): string {
  if (!iso) return "Sin fecha";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Reciente";
  return d.toLocaleString("es-PE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
