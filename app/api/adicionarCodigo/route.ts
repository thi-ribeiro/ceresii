import { pool } from "@/lib/tidb";
import { NextResponse } from "next/server";
import { RowDataPacket } from "mysql2";

interface CodigoRow extends RowDataPacket {
  nome_produto: string;
  marca_produto: string;
  codigo_produto: number;
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const marca_produto = String(body.marca_produto ?? "").trim();
    const nome_produto = String(body.nome_produto ?? "").trim();
    const codigo_produto = String(body.codigo_produto ?? "").trim();

    if (!marca_produto || !nome_produto || !codigo_produto) {
      return NextResponse.json(
        { error: "Preencha marca, nome e código do produto." },
        { status: 400 },
      );
    }

    // 1. Verifica se o código já existe no banco
    const [rows] = await pool.query<CodigoRow[]>(
      "SELECT nome_produto, marca_produto FROM codigos_produtos WHERE codigo_produto = ? LIMIT 1",
      [codigo_produto],
    );

    if (rows.length > 0) {
      const item = rows[0];
      return NextResponse.json(
        {
          error: `Código ${codigo_produto} já cadastrado em ${item.nome_produto} (${item.marca_produto}).`,
        },
        { status: 409 },
      );
    }

    // 2. Insere se estiver livre
    await pool.query(
      "INSERT INTO codigos_produtos (marca_produto, nome_produto, codigo_produto) VALUES (?, ?, ?)",
      [marca_produto, nome_produto, codigo_produto],
    );

    return NextResponse.json(
      { ok: true, item: { marca_produto, nome_produto, codigo_produto } },
      { status: 201 },
    );
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "Esse código já está cadastrado." },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "Erro ao salvar código no banco." },
      { status: 500 },
    );
  }
}
