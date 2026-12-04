/**
 * scripts/cleanup-audit-logs.js
 *
 * Limpieza programada de la colección `audit_logs`.
 *
 * Elimina los registros de auditoría cuyo `timestamp` supera la ventana
 * de retención (`AUDIT_LOG_RETENTION_DAYS`, por defecto 90 días), la
 * misma regla que aplica la ruta cron `/api/cron/cleanup-audit` en el
 * despliegue de Vercel. Esta versión CLI es la que ejecuta el cron del
 * sistema operativo en despliegues autohospedados (ver ops/crontab).
 *
 * Uso manual:        npm run maintenance:cleanup-audit
 * Días a medida:     node scripts/cleanup-audit-logs.js --days=30
 *
 * Requiere MONGODB_URI y MONGODB_DB en .env.local (ver .env.example).
 */

const { MongoClient } = require("mongodb");
require("dotenv").config({ path: ".env.local" });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

if (!uri || !dbName) {
  console.error("[cleanup-audit] Faltan MONGODB_URI o MONGODB_DB en .env.local");
  process.exit(1);
}

function resolveDays() {
  const arg = process.argv.find((a) => a.startsWith("--days="));
  const raw = arg ? Number(arg.split("=")[1]) : Number(process.env.AUDIT_LOG_RETENTION_DAYS ?? 90);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 90;
}

async function run() {
  const retentionDays = resolveDays();
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const result = await db
      .collection("audit_logs")
      .deleteMany({ timestamp: { $lt: cutoff } });
    console.log(
      `[cleanup-audit] OK — retención ${retentionDays} días, corte ${cutoff.toISOString()}, ` +
        `${result.deletedCount ?? 0} registros eliminados.`
    );
  } catch (error) {
    console.error("[cleanup-audit] ERROR:", error);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

run();
