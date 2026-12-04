export const kpis = {
  icen: { value: "+2.1 °C", label: "ICEN Niño 1+2", trend: "up" },
  lluvia: { value: "48 mm", label: "Precipitación 24h", trend: "up" },
  rios: { value: "17 ríos", label: "Ríos en alerta", trend: "warning" },
  poblacion: { value: "128,400", label: "Población expuesta", trend: "neutral" },
};

export const alertasActivas = [
  { id: 1, nivel: "rojo", titulo: "Evacuación preventiva — Bajo Piura", zona: "Piura, Castilla, Catacaos", hora: "Hace 8 minutos" },
  { id: 2, nivel: "naranja", titulo: "Restricción vial — Puente Bolognesi", zona: "Piura Centro", hora: "Hace 25 minutos" },
  { id: 3, nivel: "amarillo", titulo: "Preparación de albergues — Lambayeque", zona: "Chiclayo, Lambayeque", hora: "Hace 1 hora" },
];

export const topZonasCriticas = [
  { id: 1, nombre: "Tumbes", score: 92, color: "rojo", motivo: "Caudal de río y lluvia extrema" },
  { id: 2, nombre: "Piura", score: 87, color: "rojo", motivo: "Desborde y saturación de suelos" },
  { id: 3, nombre: "Chiclayo", score: 81, color: "naranja", motivo: "Drenaje urbano saturado" },
  { id: 4, nombre: "Trujillo", score: 76, color: "naranja", motivo: "Riesgo de huaicos en quebradas" },
  { id: 5, nombre: "Chimbote", score: 71, color: "naranja", motivo: "Marea alta y lluvia" },
];