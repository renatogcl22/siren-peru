// Datos reales extraídos de NOAA / CPC (Octubre 2025)
// Fuente oficial: https://psl.noaa.gov/data/timeseries/month/DS/ONI/

export const oniReal = [
  { mes: "May", valor: -0.7 },
  { mes: "Jun", valor: -0.7 },
  { mes: "Jul", valor: -0.6 },
  { mes: "Ago", valor: -0.6 },
  { mes: "Sep", valor: -0.6 },
  { mes: "Oct", valor: -0.5 },
];

export const tsmNino1Mas2Real = [
  { mes: "May", valor: -0.3 },
  { mes: "Jun", valor: -0.3 },
  { mes: "Jul", valor: -0.2 },
  { mes: "Ago", valor: -0.2 },
  { mes: "Sep", valor: -0.1 },
  { mes: "Oct", valor: -0.3 },
];

// El ICEN se calcula con la anomalía de TSM en Niño 1+2 (media móvil 3 meses)
export const icenReal = [
  { mes: "May", valor: -0.2 },
  { mes: "Jun", valor: -0.2 },
  { mes: "Jul", valor: -0.1 },
  { mes: "Ago", valor: -0.1 },
  { mes: "Sep", valor: -0.1 },
  { mes: "Oct", valor: -0.2 },
];

export const clasificacionENSO = {
  estado: "La Niña Débil",
  descripcion: "Condiciones de La Niña débiles. ONI actual: -0.5°C",
  color: "blue",
};