import { NextResponse } from "next/server";
import { pool } from "@/lib/tidb";

export async function GET() {
    try {
        const [rows] = await pool.query("SELECT 1 AS ok");
        return NextResponse.json({ connected: true, rows });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Erro desconhecido";
        return NextResponse.json({ connected: false, error: message }, { status: 500 });
    }
}