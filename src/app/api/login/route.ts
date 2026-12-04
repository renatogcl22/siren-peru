import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import {
  createSessionToken,
  hashPassword,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Ingresa tu correo y contraseña" },
        { status: 400 }
      );
    }

    const users = await sql`
      SELECT *
      FROM usuarios
      WHERE LOWER(email) = ${email}
      LIMIT 1
    `;

    if (users.length === 0) {
      return NextResponse.json(
        { error: "Credenciales incorrectas" },
        { status: 401 }
      );
    }

    const user = users[0] as {
      id: number | string;
      email: string;
      password: string;
      nombre?: string;
    };

    const { valid, needsRehash } = verifyPassword(password, user.password || "");
    if (!valid) {
      return NextResponse.json(
        { error: "Credenciales incorrectas" },
        { status: 401 }
      );
    }

    // Si la contraseña aún estaba en texto plano, migrarla de forma transparente a scrypt
    if (needsRehash) {
      try {
        const hashed = hashPassword(password);
        await sql`UPDATE usuarios SET password = ${hashed} WHERE id = ${user.id}`;
      } catch (rehashErr) {
        console.warn("No se pudo actualizar hash de contraseña (revisar longitud de columna):", rehashErr);
      }
    }

    const token = createSessionToken({
      id: user.id,
      email: user.email,
      nombre: user.nombre,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        nombre: user.nombre || "Admin COER",
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Error en el servidor" },
      { status: 500 }
    );
  }
}
