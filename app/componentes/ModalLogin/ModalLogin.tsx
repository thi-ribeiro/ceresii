"use client";

import { useState, type FormEvent } from "react";
import { FiX } from "react-icons/fi";
import type { SessionUser } from "@/lib/auth-shared";
import { useToast } from "@/app/context/Toast/toast";

type ModalLoginProps = {
  aberto: boolean;
  onFechar: () => void;
  onSucesso: (user: SessionUser) => void;
};

export function ModalLogin({ aberto, onFechar, onSucesso }: ModalLoginProps) {
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const { mostrarToast } = useToast();

  if (!aberto) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro(null);

    const usuarioLimpo = usuario.trim();
    if (!usuarioLimpo || !senha) {
      setErro("Informe usuário e senha.");
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usuario: usuarioLimpo, senha }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        user?: SessionUser;
        error?: string;
      };

      if (!res.ok || !data.user) {
        setErro(data.error ?? "Usuário ou senha inválidos.");
        return;
      }

      setSenha("");
      mostrarToast(`Bem-vindo, ${data.user.usuario}!`, "sucesso");
      onSucesso(data.user);
      onFechar();
    } catch {
      setErro("Falha de conexão ao tentar entrar.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-login"
      onClick={onFechar}
    >
      <div className="modal-login" onClick={(e) => e.stopPropagation()}>
        <div className="modal-login-header">
          <h2 id="titulo-modal-login">Entrar no Ceres II</h2>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar login"
            disabled={enviando}
          >
            <FiX size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-login-form">
          <label>
            Usuário
            <input
              type="text"
              name="usuario"
              autoComplete="username"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="ex: admin"
              disabled={enviando}
              autoFocus
            />
          </label>

          <label>
            Senha
            <input
              type="password"
              name="senha"
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
              disabled={enviando}
            />
          </label>

          {erro && <p className="modal-login-erro">{erro}</p>}

          <div className="modal-login-acoes">
            <button type="button" onClick={onFechar} disabled={enviando}>
              Cancelar
            </button>
            <button type="submit" disabled={enviando}>
              {enviando ? "Entrando..." : "Entrar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
