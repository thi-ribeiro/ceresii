"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type AuthUser = Record<string, unknown>;

export type LoginCredentials = {
  email: string;
  password: string;
  [key: string]: unknown;
};

export type RegisterData = {
  email: string;
  password: string;
  name?: string;
  [key: string]: unknown;
};

export type AuthErrorData = unknown;

export class AuthApiError extends Error {
  status: number;
  data: AuthErrorData;

  constructor(message: string, status: number, data: AuthErrorData) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.data = data;
  }
}

// Altere estas rotas quando as APIs forem criadas.
export const AUTH_ROUTES = {
  login: "/api/auth/login",
  register: "/api/auth/register",
  logout: "/api/auth/logout",
  me: "/api/auth/me",
  refresh: "/api/auth/refresh",
} as const;

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
const TOKEN_STORAGE_KEY = "auth_token";

type ApiResponse = Record<string, unknown>;
type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown };

type LoginContextValue = {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  register: (data: RegisterData) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<AuthUser | null>;
  fetchCurrentUser: () => Promise<AuthUser | null>;
  clearError: () => void;
};

const LoginContext = createContext<LoginContextValue | undefined>(undefined);

function isRecord(value: unknown): value is ApiResponse {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (!isRecord(data)) return fallback;

  if (typeof data.message === "string") return data.message;
  if (typeof data.error === "string") return data.error;

  if (isRecord(data.data)) {
    if (typeof data.data.message === "string") return data.data.message;
    if (typeof data.data.error === "string") return data.data.error;
  }

  return fallback;
}

function extractUser(data: unknown): AuthUser {
  if (!isRecord(data)) {
    throw new AuthApiError(
      "A resposta da API não contém um usuário válido.",
      200,
      data,
    );
  }

  if (isRecord(data.user)) return data.user;

  if (isRecord(data.data)) {
    if (isRecord(data.data.user)) return data.data.user;
    if ("id" in data.data || "email" in data.data) return data.data;
  }

  if ("id" in data || "email" in data) return data;

  throw new AuthApiError(
    "A resposta da API não contém um usuário válido.",
    200,
    data,
  );
}

function extractToken(data: unknown): string | null {
  if (!isRecord(data)) return null;

  if (typeof data.token === "string") return data.token;
  if (typeof data.accessToken === "string") return data.accessToken;

  if (isRecord(data.data)) {
    if (typeof data.data.token === "string") return data.data.token;
    if (typeof data.data.accessToken === "string") return data.data.accessToken;
  }

  return null;
}

async function apiRequest<T>(
  route: string,
  token: string | null,
  options: RequestOptions = {},
): Promise<T> {
  const { body, headers, ...requestOptions } = options;
  const requestHeaders = new Headers(headers);

  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${route}`, {
    ...requestOptions,
    credentials: "include",
    headers: requestHeaders,
    body:
      body === undefined
        ? undefined
        : typeof body === "string" || body instanceof FormData
          ? body
          : JSON.stringify(body),
  });

  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new AuthApiError(
      getErrorMessage(data, `Erro na requisição (${response.status}).`),
      response.status,
      data,
    );
  }

  return data as T;
}

export function LoginProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);

  const updateToken = useCallback((nextToken: string | null) => {
    tokenRef.current = nextToken;
    setToken(nextToken);

    if (typeof window !== "undefined") {
      if (nextToken) window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }, []);

  const clearAuth = useCallback(() => {
    setUser(null);
    updateToken(null);
  }, [updateToken]);

  const handleAuthResponse = useCallback(
    (data: unknown): AuthUser => {
      const authenticatedUser = extractUser(data);
      updateToken(extractToken(data));
      setUser(authenticatedUser);
      setError(null);
      return authenticatedUser;
    },
    [updateToken],
  );

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      setIsLoading(true);
      setError(null);

      try {
        const data = await apiRequest<unknown>(
          AUTH_ROUTES.login,
          tokenRef.current,
          {
            method: "POST",
            body: credentials,
          },
        );
        return handleAuthResponse(data);
      } catch (caughtError) {
        const message =
          caughtError instanceof AuthApiError
            ? caughtError.message
            : "Não foi possível realizar o login.";
        setError(message);
        throw caughtError;
      } finally {
        setIsLoading(false);
      }
    },
    [handleAuthResponse],
  );

  const register = useCallback(
    async (data: RegisterData) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await apiRequest<unknown>(
          AUTH_ROUTES.register,
          tokenRef.current,
          {
            method: "POST",
            body: data,
          },
        );
        return handleAuthResponse(response);
      } catch (caughtError) {
        const message =
          caughtError instanceof AuthApiError
            ? caughtError.message
            : "Não foi possível realizar o cadastro.";
        setError(message);
        throw caughtError;
      } finally {
        setIsLoading(false);
      }
    },
    [handleAuthResponse],
  );

  const fetchCurrentUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const data = await apiRequest<unknown>(AUTH_ROUTES.me, tokenRef.current, {
        method: "GET",
      });
      const currentUser = extractUser(data);
      setUser(currentUser);
      setError(null);
      return currentUser;
    } catch (caughtError) {
      if (caughtError instanceof AuthApiError && caughtError.status === 401) {
        clearAuth();
        return null;
      }

      const message =
        caughtError instanceof AuthApiError
          ? caughtError.message
          : "Não foi possível carregar o usuário.";
      setError(message);
      return null;
    }
  }, [clearAuth]);

  const refresh = useCallback(async (): Promise<AuthUser | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await apiRequest<unknown>(
        AUTH_ROUTES.refresh,
        tokenRef.current,
        {
          method: "POST",
        },
      );
      const refreshedUser = extractUser(data);
      updateToken(extractToken(data));
      setUser(refreshedUser);
      return refreshedUser;
    } catch (caughtError) {
      if (caughtError instanceof AuthApiError && caughtError.status === 401) {
        clearAuth();
      } else {
        setError(
          caughtError instanceof AuthApiError
            ? caughtError.message
            : "Não foi possível renovar a sessão.",
        );
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [clearAuth, updateToken]);

  const logout = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      await apiRequest<unknown>(AUTH_ROUTES.logout, tokenRef.current, {
        method: "POST",
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof AuthApiError
          ? caughtError.message
          : "Não foi possível encerrar a sessão.",
      );
    } finally {
      clearAuth();
      setIsLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    const storedToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    tokenRef.current = storedToken;
    setToken(storedToken);

    void fetchCurrentUser().finally(() => setIsLoading(false));
  }, [fetchCurrentUser]);

  const value = useMemo<LoginContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: user !== null,
      isLoading,
      error,
      login,
      register,
      logout,
      refresh,
      fetchCurrentUser,
      clearError: () => setError(null),
    }),
    [
      user,
      token,
      isLoading,
      error,
      login,
      register,
      logout,
      refresh,
      fetchCurrentUser,
    ],
  );

  return (
    <LoginContext.Provider value={value}>{children}</LoginContext.Provider>
  );
}

export function useLogin(): LoginContextValue {
  const context = useContext(LoginContext);

  if (!context) {
    throw new Error("useLogin deve ser usado dentro de <LoginProvider>.");
  }

  return context;
}
