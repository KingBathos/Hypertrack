import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/mongodb";
import { createLogger } from "@/lib/logger";

// ──────────────────────────────────────────────────
// GET /api/health
// Endpoint de salud para monitoreo: verifica que la aplicación
// responde y que la conexión a MongoDB está operativa (ping).
// 200 → saludable · 503 → base de datos no disponible
// ──────────────────────────────────────────────────

export const dynamic = "force-dynamic";

const log = createLogger("api:health");
const startedAt = Date.now();

export async function GET() {
  const timestamp = new Date().toISOString();
  let dbStatus: "ok" | "error" = "ok";
  let dbLatencyMs: number | null = null;
  let dbError: string | undefined;

  try {
    const db = await getDb();
    const pingStart = performance.now();
    await db.command({ ping: 1 });
    dbLatencyMs = Math.round(performance.now() - pingStart);
  } catch (error) {
    dbStatus = "error";
    dbError = error instanceof Error ? error.message : "Error desconocido";
    log.error("Health check: MongoDB no responde", { error });
  }

  const healthy = dbStatus === "ok";
  if (healthy) {
    log.debug("Health check OK", { dbLatencyMs });
  }

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      timestamp,
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      environment: process.env.NODE_ENV ?? "development",
      checks: {
        database: {
          status: dbStatus,
          latencyMs: dbLatencyMs,
          ...(dbError ? { error: dbError } : {}),
        },
      },
    },
    { status: healthy ? 200 : 503 }
  );
}
