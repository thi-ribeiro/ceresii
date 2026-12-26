import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
// Ajuste o import para o seu helper de conexão MySQL
import { pool } from "@/lib/tidb";

interface ProdutoRow extends RowDataPacket {
  codigo_produto: number;
  nome_produto: string;
  marca_produto: string;
  responsavel_cadastro: string;
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();

    const codigoOriginal = Number(body.codigo_original);
    const codigoNovo = Number(String(body.codigo_produto ?? "").trim());
    const marca = String(body.marca_produto ?? "").trim();
    const nome = String(body.nome_produto ?? "").trim();
    const responsavel = String(body.responsavel_cadastro ?? "").trim();

    if (
      !Number.isFinite(codigoOriginal) ||
      !Number.isFinite(codigoNovo) ||
      codigoNovo <= 0 ||
      !marca ||
      !nome
    ) {
      return NextResponse.json(
        { error: "Preencha todos os campos corretamente." },
        { status: 400 },
      );
    }

    // Se o código mudou, garante que o novo código não pertence a outro item
    if (codigoNovo !== codigoOriginal) {
      const [existentes] = await pool.query<ProdutoRow[]>(
        "SELECT codigo_produto, nome_produto, marca_produto FROM codigos_produtos WHERE codigo_produto = ? LIMIT 1",
        [codigoNovo],
      );

      if (existentes.length > 0) {
        const dup = existentes[0];
        return NextResponse.json(
          {
            error: `Código já existe: ${dup.nome_produto} (${dup.marca_produto || "Sem marca"})`,
          },
          { status: 409 },
        );
      }
    }

    const [resultado] = await pool.query<ResultSetHeader>(
      `UPDATE codigos_produtos
       SET codigo_produto = ?,
           marca_produto = ?,
           nome_produto = ?,
           responsavel_cadastro = ?
       WHERE codigo_produto = ?`,
      [codigoNovo, marca, nome, responsavel, codigoOriginal],
    );

    if (resultado.affectedRows === 0) {
      return NextResponse.json(
        { error: "Produto original não encontrado para atualização." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      item: {
        codigo_produto: codigoNovo,
        marca_produto: marca,
        nome_produto: nome,
        responsavel_cadastro: responsavel,
      },
    });
  } catch (err) {
    console.error("Erro em PATCH /api/editarCodigo:", err);
    return NextResponse.json(
      { error: "Erro interno ao atualizar o produto." },
      { status: 500 },
    );
  }
}
