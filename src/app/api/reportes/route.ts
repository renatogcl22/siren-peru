import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getServerSession } from "@/lib/auth";

const ESTADOS_VALIDOS = new Set(["En validación", "Validado", "Rechazado"]);

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const reportes = await sql`SELECT * FROM reportes ORDER BY created_at DESC`;
    return NextResponse.json(reportes);
  } catch (error) {
    console.error("GET /api/reportes error:", error);
    return NextResponse.json({ error: "Error al obtener reportes" }, { status: 500 });
  }
}

// POST queda abierto para que la app ciudadana /reportaloya pueda enviar emergencias sin login
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const tipo = typeof body?.tipo === "string" ? body.tipo.trim().slice(0, 80) : "";
    const ubicacion =
      typeof body?.ubicacion === "string" && body.ubicacion.trim()
        ? body.ubicacion.trim().slice(0, 200)
        : "Ubicación no especificada";
    const descripcion =
      typeof body?.descripcion === "string" ? body.descripcion.trim().slice(0, 1000) : "";
    const gravedad =
      typeof body?.gravedad === "string" && body.gravedad.trim()
        ? body.gravedad.trim().slice(0, 60)
        : "Media (Requiere atención)";

    if (!tipo || !descripcion) {
      return NextResponse.json(
        { error: "Tipo y descripción son obligatorios" },
        { status: 400 }
      );
    }

    let latitud: number | null = null;
    let longitud: number | null = null;

    if (body?.latitud != null && body?.longitud != null) {
      const latNum = Number(body.latitud);
      const lngNum = Number(body.longitud);
      if (
        !Number.isNaN(latNum) &&
        !Number.isNaN(lngNum) &&
        latNum >= -90 &&
        latNum <= 90 &&
        lngNum >= -180 &&
        lngNum <= 180
      ) {
        latitud = latNum;
        longitud = lngNum;
      }
    }

    await sql`
      INSERT INTO reportes (tipo, ubicacion, descripcion, gravedad, latitud, longitud)
      VALUES (${tipo}, ${ubicacion}, ${descripcion}, ${gravedad}, ${latitud}, ${longitud})
    `;

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/reportes error:", error);
    return NextResponse.json({ error: "Error al guardar reporte" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = Number(body?.id);
    const estado = typeof body?.estado === "string" ? body.estado.trim() : "";

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID de reporte inválido" }, { status: 400 });
    }
    if (!ESTADOS_VALIDOS.has(estado)) {
      return NextResponse.json({ error: "Estado no permitido" }, { status: 400 });
    }

    await sql`UPDATE reportes SET estado = ${estado} WHERE id = ${id}`;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUT /api/reportes error:", error);
    return NextResponse.json({ error: "Error al actualizar reporte" }, { status: 500 });
  }
}
