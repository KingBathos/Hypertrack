/**
 * src/lib/logger.ts
 *
 * Logger estructurado de la aplicación.
 *
 * Emite una línea JSON por evento (nivel, marca de tiempo ISO, módulo y
 * mensaje) para que la salida pueda ser recolectada y consultada por
 * cualquier herramienta de monitoreo (consola de Vercel, agregadores de
 * logs, etc.) sin necesidad de parsear texto libre.
 *
 * Niveles: debug < info < warn < error.
 * El nivel mínimo activo se controla con la variable de entorno
 * `LOG_LEVEL` (por defecto `info`; en producción se recomienda `info`,
 * en desarrollo `debug`).
 *
 * Uso:
 *   import { createLogger } from "@/lib/logger";
 *   const log = createLogger("api:auth");
 *   log.info("Inicio de sesión exitoso", { userId, role });
 *   log.error("Fallo de conexión", { error });
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function resolveMinLevel(): LogLevel {
  const raw = (process.env.LOG_LEVEL ?? "info").toLowerCase();
  return raw === "debug" || raw === "warn" || raw === "error" ? raw : "info";
}

/** Serializa valores no planos (Error, Date) a formas representables en JSON. */
function serialize(value: unknown): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack };
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}

class Logger {
  constructor(private readonly module: string) {}

  private emit(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[resolveMinLevel()]) return;

    const entry: Record<string, unknown> = {
      ts: new Date().toISOString(),
      level,
      module: this.module,
      msg: message,
    };
    if (meta) {
      for (const [key, value] of Object.entries(meta)) {
        entry[key] = serialize(value);
      }
    }

    const line = JSON.stringify(entry);
    if (level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else console.log(line);
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.emit("debug", message, meta);
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.emit("info", message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.emit("warn", message, meta);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.emit("error", message, meta);
  }

  /** Crea un logger hijo con el mismo módulo y un subcontexto fijo. */
  child(subModule: string): Logger {
    return new Logger(`${this.module}:${subModule}`);
  }
}

/** Crea un logger etiquetado por módulo (ruta API, servicio, DAO, etc.). */
export function createLogger(module: string): Logger {
  return new Logger(module);
}

/** Logger genérico de aplicación. Preferir `createLogger` por módulo. */
export const logger = createLogger("app");
