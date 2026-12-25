import mysql from "mysql2/promise";

const globalForTidb = globalThis as unknown as {
  tidbPool?: mysql.Pool;
};

const sslEnabled = process.env.DB_ENABLE_SSL === "true";

export const pool =
  globalForTidb.tidbPool ??
  mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 4000,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 5,
    maxIdle: 2,
    idleTimeout: 25000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    ...(sslEnabled
      ? {
          ssl: {
            minVersion: "TLSv1.2",
            rejectUnauthorized: true,
          },
        }
      : {}),
  });

if (process.env.NODE_ENV !== "production") {
  globalForTidb.tidbPool = pool;
}
