import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/tidb";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

    if (q) {
      const like = `%${q}%`;
      const [rows] = await pool.query(
        `SELECT codigo_produto, nome_produto, marca_produto
         FROM codigos_produtos
         WHERE CAST(codigo_produto AS CHAR) LIKE ?
            OR nome_produto COLLATE utf8mb4_0900_ai_ci LIKE ?
            OR marca_produto COLLATE utf8mb4_0900_ai_ci LIKE ?`,
        [like, like, like],
      );
      return NextResponse.json({ rows });
    }

    const [rows] = await pool.query(
      `SELECT codigo_produto, nome_produto, marca_produto
       FROM codigos_produtos
       ORDER BY nome_produto ASC`,
    );

    return NextResponse.json({ rows });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao consultar produtos";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
