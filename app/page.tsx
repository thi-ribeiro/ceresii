"use client";

import { useEffect, useMemo, useState } from "react";
import groupBy from "lodash/groupBy";
import { FiSearch, FiRefreshCw, FiX } from "react-icons/fi";
import { useToast } from "./context/Toast/toast";
import { DrawerNovoCodigo } from "./componentes/DrawerNovoCodigo/DrawerNovoCodigo";
import { IoAdd } from "react-icons/io5";
import { DrawerEditarCodigo } from "./componentes/DrawerEditarCodigo/DrawerEditarCodigo";
import type { SessionUser } from "@/lib/auth-shared";
import { ModalLogin } from "./componentes/ModalLogin/ModalLogin";

type Produto = {
  codigo_produto: number;
  nome_produto: string;
  marca_produto: string;
  responsavel_cadastro: string;
};

export default function ListaProdutos() {
  const [busca, setBusca] = useState("");
  const [catalogo, setCatalogo] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [drawerAberto, setDrawerAberto] = useState(false);
  const [itemEditando, setItemEditando] = useState<Produto | null>(null);
  const [modalLoginAberto, setModalLoginAberto] = useState(false);

  const [usuario, setUsuario] = useState<SessionUser | null>(null);
  const [verificandoAuth, setVerificandoAuth] = useState(true);

  const { mostrarToast } = useToast();

  const isLoggedIn = Boolean(usuario);
  const isAdmin = usuario?.tipo === "admin";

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
      setVerificandoAuth(true);
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) {
          if (ativo) setUsuario(null);
          return;
        }
        const data = (await res.json().catch(() => ({}))) as {
          user?: SessionUser | null;
        };
        if (ativo) setUsuario(data.user ?? null);
      } catch {
        if (ativo) setUsuario(null);
      } finally {
        if (ativo) setVerificandoAuth(false);
      }
    })();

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

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    setUsuario(null);
    setDrawerAberto(false);
    setItemEditando(null);
    mostrarToast("Sessão encerrada.", "alerta");
  };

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

  const CodigoProduto = ({
    codigo,
    limite = 5,
    onClick,
  }: {
    codigo: number | string;
    limite?: number;
    onClick?: () => void;
  }) => {
    const texto = String(codigo ?? "").trim();
    const faltam = Math.max(0, limite - texto.length);

    return (
      <button type="button" className="codigo-produto" onClick={onClick}>
        {Array.from({ length: faltam }, (_, i) => (
          <span key={i} className="lzeros">
            0
          </span>
        ))}
        {texto}
      </button>
    );
  };

  return (
    <>
      <div className="barra-sessao">
        {verificandoAuth ? (
          <span>...</span>
        ) : isLoggedIn ? (
          <>
            <span className="barra-sessao-info">
              <span>{usuario?.usuario}</span>
              <span className="barra-sessao-perfil">· {usuario?.tipo}</span>
            </span>
            <button type="button" onClick={handleLogout}>
              Sair
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setModalLoginAberto(true)}>
            Entrar
          </button>
        )}
      </div>

      <ModalLogin
        aberto={modalLoginAberto}
        onFechar={() => setModalLoginAberto(false)}
        onSucesso={(user) => setUsuario(user)}
      />

      <div className="principal-codigos">
        {isAdmin && (
          <div className="botao-flutuante">
            <IoAdd
              size={30}
              aria-hidden="true"
              onClick={() => setDrawerAberto(true)}
            />
          </div>
        )}

        {isAdmin && (
          <>
            <DrawerNovoCodigo
              aberto={drawerAberto}
              onFechar={() => setDrawerAberto(false)}
              catalogo={catalogo}
              onCriado={(novo) => setCatalogo((prev) => [novo, ...prev])}
            />

            <DrawerEditarCodigo
              aberto={Boolean(itemEditando)}
              item={itemEditando}
              catalogo={catalogo}
              onFechar={() => setItemEditando(null)}
              onAtualizado={(atualizado) => {
                const codigoOriginal = itemEditando?.codigo_produto;
                setCatalogo((prev) =>
                  prev.map((p) =>
                    String(p.codigo_produto) === String(codigoOriginal)
                      ? atualizado
                      : p,
                  ),
                );
              }}
              onExcluido={(codigoRemovido) => {
                setCatalogo((prev) =>
                  prev.filter(
                    (p) => Number(p.codigo_produto) !== Number(codigoRemovido),
                  ),
                );
              }}
            />
          </>
        )}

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
                    <CodigoProduto
                      codigo={item.codigo_produto}
                      onClick={() => {
                        if (isAdmin) setItemEditando(item);
                      }}
                    />
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
