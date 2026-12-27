export const SESSION_COOKIE_NAME = "ceres_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 dias

export type SessionUser = {
  id: number;
  usuario: string;
  tipo: string; // ex: "admin" | "repositor"
};
