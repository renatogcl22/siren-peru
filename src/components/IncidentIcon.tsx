"use client";

import {
  Waves,
  Mountain,
  CloudRain,
  DropletOff,
  ZapOff,
  AlertTriangle,
  FileWarning,
} from "lucide-react";

export default function IncidentIcon({
  tipo,
  className = "w-5 h-5 text-[#111111]",
}: {
  tipo?: string;
  className?: string;
}) {
  const t = (tipo || "").toLowerCase();

  if (t.includes("inundaci")) {
    return <Waves className={className} strokeWidth={1.6} />;
  }
  if (t.includes("huaico") || t.includes("desliz")) {
    return <Mountain className={className} strokeWidth={1.6} />;
  }
  if (t.includes("desborde") || t.includes("río") || t.includes("rio") || t.includes("lluvia")) {
    return <CloudRain className={className} strokeWidth={1.6} />;
  }
  if (t.includes("agua")) {
    return <DropletOff className={className} strokeWidth={1.6} />;
  }
  if (t.includes("luz") || t.includes("eléctr") || t.includes("electr")) {
    return <ZapOff className={className} strokeWidth={1.6} />;
  }
  if (t.includes("vía") || t.includes("via") || t.includes("bloque")) {
    return <AlertTriangle className={className} strokeWidth={1.6} />;
  }

  return <FileWarning className={className} strokeWidth={1.6} />;
}
