/**
 * src/instrumentation.ts
 *
 * Hook de arranque de Next.js: se ejecuta una vez cuando el servidor
 * inicia. Registra el evento de arranque con el logger estructurado
 * para dejar constancia observable del despliegue activo.
 */

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { createLogger } = await import("./lib/logger");
    createLogger("startup").info("HyperTrack iniciado", {
      nodeEnv: process.env.NODE_ENV ?? "development",
      nodeVersion: process.version,
    });
  }
}
