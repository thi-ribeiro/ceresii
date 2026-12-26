import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { pool } from "@/lib/tidb";

export async function DELETE(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const codigoOriginal = Number(body.codigo_original ?? body.codigo_produto);

    if (!Number.isFinite(codigoOriginal) || codigoOriginal <= 0) {
      return NextResponse.json(
        { error: "Código do produto inválido." },
        { status: 400 },
      );
    }

    const [resultado] = await pool.query<ResultSetHeader>(
      "DELETE FROM codigos_produtos WHERE codigo_produto = ?",
      [codigoOriginal],
    );

    if (resultado.affectedRows === 0) {
      return NextResponse.json(
        { error: "Produto não encontrado." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      codigo_produto: codigoOriginal,
    });
  } catch (err) {
    console.error("Erro em DELETE /api/apagarCodigo:", err);
    return NextResponse.json(
      { error: "Erro interno ao apagar o produto." },
      { status: 500 },
    );
  }
}
