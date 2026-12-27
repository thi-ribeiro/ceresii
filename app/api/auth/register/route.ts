import { NextResponse } from "next/server";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { pool } from "@/lib/tidb";

export async function POST(request: Request) {
  try {
    const session = await getSessionUser();
    if (!session || session.tipo !== "admin") {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const body = (await request.json()) as {
      usuario?: string;
      senha?: string;
      tipo?: string;
    };

    const usuario = body.usuario?.trim().toLowerCase();
    const senha = body.senha ?? "";
    const tipo = body.tipo === "admin" ? "admin" : "repositor";

    if (!usuario || senha.length < 6) {
      return NextResponse.json(
        { error: "Informe usuário e senha (mínimo 6 caracteres)." },
        { status: 400 },
      );
    }

    const senhaHash = hashPassword(senha);

    await pool.execute(
      "INSERT INTO usuarios (usuario, senha, tipo) VALUES (?, ?, ?)",
      [usuario, senhaHash, tipo],
    );

    return NextResponse.json({ user: { usuario, tipo } }, { status: 201 });
  } catch (err: unknown) {
    const code =
      (err as { code?: string; cause?: { code?: string } })?.code ??
      (err as { cause?: { code?: string } })?.cause?.code;

    if (code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "Usuário já existe." },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { error: "Erro interno ao cadastrar usuário." },
      { status: 500 },
    );
  }
}
