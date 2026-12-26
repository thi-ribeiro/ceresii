"use client";

import { useState } from "react";
import styles from "./DrawerEditarCodigo.module.css";
import { useToast } from "@/app/context/Toast/toast";

export type Produto = {
  codigo_produto: number;
  nome_produto: string;
  marca_produto: string;
  responsavel_cadastro: string;
};

type DrawerEditarCodigoProps = {
  aberto: boolean;
  item: Produto | null;
  catalogo: Produto[];
  onFechar: () => void;
  onAtualizado: (atualizado: Produto) => void;
  onExcluido: (codigoProduto: number) => void;
};

export function DrawerEditarCodigo({
  aberto,
  item,
  catalogo,
  onFechar,
  onAtualizado,
  onExcluido,
}: DrawerEditarCodigoProps) {
  if (!aberto || !item) return null;

  return (
    <DrawerEditarConteudo
      key={String(item.codigo_produto)}
      item={item}
      catalogo={catalogo}
      onFechar={onFechar}
      onAtualizado={onAtualizado}
      onExcluido={onExcluido}
    />
  );
}

function DrawerEditarConteudo({
  item,
  catalogo,
  onFechar,
  onAtualizado,
  onExcluido,
}: {
  item: Produto;
  catalogo: Produto[];
  onFechar: () => void;
  onAtualizado: (produto: Produto) => void;
  onExcluido: (codigoProduto: number) => void;
}) {
  const { mostrarToast } = useToast();
  const [salvando, setSalvando] = useState(false);

  const [form, setForm] = useState({
    codigo_produto: String(item.codigo_produto ?? ""),
    marca_produto: item.marca_produto ?? "",
    nome_produto: item.nome_produto ?? "",
    responsavel_cadastro: item.responsavel_cadastro ?? "",
  });

  const [excluindo, setExcluindo] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);

  const handleExcluir = async () => {
    if (!item) return;

    if (!confirmandoExclusao) {
      setConfirmandoExclusao(true);
      return;
    }

    setExcluindo(true);
    try {
      const codigoAlvo = Number(item.codigo_produto);
      const res = await fetch("/api/ApagarCodigo", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo_original: codigoAlvo }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Falha ao excluir produto.");

      mostrarToast("Produto excluído.", "sucesso");
      onExcluido(codigoAlvo);
      onFechar();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao excluir.";
      mostrarToast(msg, "erro");
    } finally {
      setExcluindo(false);
      setConfirmandoExclusao(false);
    }
  };

  const marcasUnicas = Array.from(
    new Set(
      catalogo
        .map((i) => i.marca_produto?.trim())
        .filter((m): m is string => Boolean(m)),
    ),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvando) return;

    const codigoNovo = form.codigo_produto.trim();
    const codigoOriginal = String(item.codigo_produto ?? "").trim();

    const duplicado = catalogo.find((entry) => {
      const cod = String(entry.codigo_produto ?? "").trim();
      return cod === codigoNovo && cod !== codigoOriginal;
    });

    if (duplicado) {
      mostrarToast(
        `Código já existe: ${duplicado.nome_produto} (${duplicado.marca_produto ?? "Sem marca"})`,
        "erro",
      );
      return;
    }

    setSalvando(true);
    try {
      const res = await fetch("/api/EditarCodigo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          codigo_original: item.codigo_produto,
          codigo_produto: codigoNovo,
          marca_produto: form.marca_produto.trim(),
          nome_produto: form.nome_produto.trim(),
          responsavel_cadastro: form.responsavel_cadastro.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);

      const atualizado: Produto = data.item ?? {
        codigo_produto: codigoNovo,
        marca_produto: form.marca_produto.trim(),
        nome_produto: form.nome_produto.trim(),
        responsavel_cadastro: form.responsavel_cadastro.trim(),
      };

      onAtualizado(atualizado);
      mostrarToast("Produto atualizado!", "sucesso");
      onFechar();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao atualizar";
      mostrarToast(msg, "erro");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <>
      <div
        className={`${styles.backdrop} ${styles.aberto}`}
        onClick={() => !salvando && onFechar()}
      />

      <aside className={`${styles.painel} ${styles.aberto}`}>
        <div className={styles.header}>
          <h2>Editar Produto</h2>
          <button
            type="button"
            className={styles.fechar}
            disabled={salvando}
            onClick={onFechar}
          >
            ✕
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.campo}>
            <label htmlFor="edit_codigo_produto">Código do produto</label>
            <input
              id="edit_codigo_produto"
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
            <label htmlFor="edit_marca_produto">Marca</label>
            <input
              id="edit_marca_produto"
              type="text"
              list="lista-marcas-editar"
              required
              value={form.marca_produto}
              onChange={(e) =>
                setForm({ ...form, marca_produto: e.target.value })
              }
            />
            <datalist id="lista-marcas-editar">
              {marcasUnicas.map((marca) => (
                <option key={marca} value={marca} />
              ))}
            </datalist>
          </div>

          <div className={styles.campo}>
            <label htmlFor="edit_nome_produto">Nome do produto</label>
            <input
              id="edit_nome_produto"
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
              type="button"
              className={styles.botaoExcluir}
              onClick={handleExcluir}
              disabled={salvando || excluindo}
            >
              {excluindo
                ? "Excluindo..."
                : confirmandoExclusao
                  ? "Confirmar?"
                  : "Excluir"}
            </button>

            <button
              type="submit"
              className={styles.btnPrimario}
              disabled={salvando}
            >
              {salvando ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
