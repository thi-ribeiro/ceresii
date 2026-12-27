import { NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";
import { SESSION_COOKIE_NAME } from "@/lib/auth-shared";
import { pool } from "@/lib/tidb";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      usuario?: string;
      senha?: string;
    };

    const usuarioInput = body.usuario?.trim().toLowerCase();
    const senha = body.senha;

    if (!usuarioInput || !senha) {
      return NextResponse.json(
        { error: "Informe usuário e senha." },
        { status: 400 },
      );
    }

    const [rows] = await pool.execute(
      "SELECT id, usuario, senha, tipo FROM usuarios WHERE LOWER(usuario) = ? LIMIT 1",
      [usuarioInput],
    );

    const usuarioRow = Array.isArray(rows)
      ? (rows[0] as
          | {
              id: number;
              usuario: string;
              senha: string;
              tipo: string;
            }
          | undefined)
      : undefined;

    if (!usuarioRow || !verifyPassword(senha, usuarioRow.senha)) {
      return NextResponse.json(
        { error: "Usuário ou senha inválidos." },
        { status: 401 },
      );
    }

    const sessionUser = {
      id: usuarioRow.id,
      usuario: usuarioRow.usuario,
      tipo: usuarioRow.tipo,
    };

    const token = createSessionToken(sessionUser);
    const response = NextResponse.json({ user: sessionUser });
    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());

    return response;
  } catch (err) {
    console.error("ERRO LOGIN:", err);
    return NextResponse.json(
      { error: "Erro interno ao fazer login." },
      { status: 500 },
    );
  }
}
