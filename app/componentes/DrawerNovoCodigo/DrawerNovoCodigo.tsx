"use client";

import { useState } from "react";
import styles from "./DrawerNovoCodigo.module.css";
// ajuste o import do seu hook/contexto de Toast:
import { useToast } from "@/app/context/Toast/toast";

export interface Produto {
  codigo_produto: number;
  nome_produto: string;
  marca_produto: string;
  responsavel_cadastro: string;
}

interface FormNovoProduto {
  codigo_produto: string;
  marca_produto: string;
  nome_produto: string;
  responsavel_cadastro: string;
}

interface DrawerNovoCodigoProps {
  aberto: boolean;
  onFechar: () => void;
  catalogo: Produto[];
  onCriado: (novo: Produto) => void;
}

export function DrawerNovoCodigo({
  aberto,
  onFechar,
  catalogo,
  onCriado,
}: DrawerNovoCodigoProps) {
  const { mostrarToast } = useToast(); // ajuste para o nome da função do seu ToastContext
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState<FormNovoProduto>({
    codigo_produto: "",
    marca_produto: "",
    nome_produto: "",
    responsavel_cadastro: "",
  });

  const marcasUnicas = Array.from(
    new Set(catalogo.map((i) => i.marca_produto).filter(Boolean)),
  );

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvando) return;

    const codigoLimpo = form.codigo_produto.trim();
    const existente = catalogo.find(
      (item) => String(item.codigo_produto ?? "").trim() === codigoLimpo,
    );

    if (existente) {
      mostrarToast(
        `Código já existe: ${existente.nome_produto} (${existente.marca_produto})`,
        "erro",
      );
      return;
    }

    setSalvando(true);
    try {
      const res = await fetch("/api/adicionarCodigo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo_produto: codigoLimpo,
          marca_produto: form.marca_produto.trim(),
          nome_produto: form.nome_produto.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);

      onCriado(data.item);
      setForm({
        codigo_produto: "",
        marca_produto: "",
        nome_produto: "",
        responsavel_cadastro: "",
      });
      mostrarToast("Código cadastrado!", "sucesso");
      onFechar();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar";
      mostrarToast(msg, "erro");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <>
      <div
        className={`${styles.backdrop} ${aberto ? styles.aberto : ""}`}
        onClick={() => !salvando && onFechar()}
      />

      <aside
        className={`${styles.painel} ${aberto ? styles.aberto : ""}`}
        aria-hidden={!aberto}
      >
        <div className={styles.header}>
          <h2>Novo Produto</h2>
          <button
            type="button"
            className={styles.fechar}
            disabled={salvando}
            onClick={onFechar}
          >
            ✕
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSalvar}>
          <div className={styles.campo}>
            <label htmlFor="codigo_produto">Código do produto</label>
            <input
              id="codigo_produto"
              type="text"
              inputMode="numeric"
              required
              value={form.codigo_produto}
              onChange={(e) =>
                setForm({ ...form, codigo_produto: e.target.value })
              }
            />
          </div>

          <div className={styles.campo}>
            <label htmlFor="marca_produto">Marca</label>
            <input
              id="marca_produto"
              type="text"
              list="lista-marcas"
              required
              value={form.marca_produto}
              onChange={(e) =>
                setForm({ ...form, marca_produto: e.target.value })
              }
            />
            <datalist id="lista-marcas">
              {marcasUnicas.map((marca) => (
                <option key={marca} value={marca} />
              ))}
            </datalist>
          </div>

          <div className={styles.campo}>
            <label htmlFor="nome_produto">Nome do produto</label>
            <input
              id="nome_produto"
              type="text"
              required
              value={form.nome_produto}
              onChange={(e) =>
                setForm({ ...form, nome_produto: e.target.value })
              }
            />
          </div>

          <div className={styles.acoes}>
            <button
              type="button"
              className={styles.btnSecundario}
              disabled={salvando}
              onClick={onFechar}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={styles.btnPrimario}
              disabled={salvando}
            >
              {salvando ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
