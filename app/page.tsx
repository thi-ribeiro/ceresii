"use client";

import { useEffect, useMemo, useState } from "react";
import groupBy from "lodash/groupBy";
import { FiSearch, FiRefreshCw, FiX } from "react-icons/fi";
import { useToast } from "./context/Toast/toast";

type Produto = {
  codigo_produto: number | string;
  nome_produto: string;
  marca_produto: string | null;
  responsavel_cadastro: string | null;
};

export default function ListaProdutos() {
  const [busca, setBusca] = useState("");
  const [catalogo, setCatalogo] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const { mostrarToast } = useToast();

  const buscarCatalogo = async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await fetch("/api/codigos", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);

      setCatalogo(data.rows ?? []);
    } catch (err) {
      const mensagemErro =
        err instanceof Error ? err.message : "Falha ao carregar";

      setErro(mensagemErro);

      if (mensagemErro) {
        mostrarToast(mensagemErro, "erro");
      }
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    let ativo = true;

    (async () => {
      setCarregando(true);
      setErro(null);

      try {
        const res = await fetch("/api/codigos", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
        if (ativo) setCatalogo(data.rows ?? []);
      } catch (err) {
        const mensagemErro =
          err instanceof Error ? err.message : "Falha ao carregar";
        if (ativo) setErro(mensagemErro);

        if (mensagemErro) {
          mostrarToast(mensagemErro, "erro");
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    })();

    return () => {
      ativo = false;
    };
  }, []);

  //AGRUPAMENTO E USEMEMO PARA EVITAR REFETCH!
  const normalizar = (texto: unknown) =>
    String(texto ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const grupos = useMemo(() => {
    const q = normalizar(busca);

    const filtrados = !q
      ? catalogo
      : catalogo.filter(
          (item) =>
            normalizar(item.marca_produto).includes(q) ||
            normalizar(item.nome_produto).includes(q) ||
            normalizar(item.codigo_produto).includes(q),
        );

    return Object.entries(groupBy(filtrados, "marca_produto"));
  }, [catalogo, busca]);

  const CodigoProduto = ({ codigo }: { codigo: number | string }) => {
    const texto = String(codigo);

    return (
      <div className="codigo-produto">
        {texto.length < 5 && <span className="lzeros">0</span>}
        {texto}
      </div>
    );
  };

  return (
    <div className="principal-codigos">
      <div className="principal-busca-codigos">
        <FiSearch size={18} aria-hidden="true" />
        <input
          value={busca}
          type="text"
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Código, produto ou marca..."
        />
        {busca && (
          <button
            type="button"
            className="botao-limpar-busca"
            onClick={() => setBusca("")}
            aria-label="Limpar busca"
          >
            <FiX size={16} />
          </button>
        )}

        <button
          type="button"
          onClick={buscarCatalogo}
          disabled={carregando}
          aria-label="Atualizar"
        >
          <FiRefreshCw size={16} />
        </button>
      </div>

      {/* {erro && <p className="error-codigos">{erro}</p>} */}

      <div className="principal-listagem-codigos">
        {carregando ? (
          <div className="loading">Carregando lista...</div>
        ) : (
          grupos.map(([marca, itens]) => (
            <div key={marca} className="wrapper-codigos-produtos">
              <h3>{marca}</h3>
              {itens.map((item, i) => (
                <div
                  key={`${marca}-${item.codigo_produto}-${i}`}
                  className="codigos-produtos"
                >
                  <div className="nome-produto">{item.nome_produto}</div>
                  <CodigoProduto codigo={item.codigo_produto} />
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
