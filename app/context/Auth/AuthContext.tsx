"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { SessionUser } from "@/lib/auth-shared";
import { useToast } from "../Toast/toast";

interface AuthContextValue {
  usuario: SessionUser | null;
  verificandoAuth: boolean;
  isLoggedIn: boolean;
  isAdmin: boolean;
  setUsuario: (user: SessionUser | null) => void;
  logout: (options?: { onSuccess?: () => void }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<SessionUser | null>(null);
  const [verificandoAuth, setVerificandoAuth] = useState(true);
  const { mostrarToast } = useToast();

  useEffect(() => {
    let ativo = true;

    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: SessionUser | null } | null) => {
        if (ativo) setUsuario(data?.user ?? null);
      })
      .catch(() => {
        if (ativo) setUsuario(null);
      })
      .finally(() => {
        if (ativo) setVerificandoAuth(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const logout = async (options?: { onSuccess?: () => void }) => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    setUsuario(null);
    mostrarToast("Sessão encerrada.", "alerta");
    options?.onSuccess?.(); //DA PRA CHAMAR OS SETS DE FORMA DIRETA AQUI? OU MELHOR CHAMAR O CALLBACK? (PRA NAO TER DEPENDENCIA)
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        verificandoAuth,
        isLoggedIn: Boolean(usuario),
        isAdmin: usuario?.tipo === "admin",
        setUsuario,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }
  return ctx;
}
