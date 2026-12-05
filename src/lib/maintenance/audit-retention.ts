/**
 * src/lib/maintenance/audit-retention.ts
 *
 * Mantenimiento programado: purga de registros de auditoría antiguos.
 *
 * La colección `audit_logs` crece con cada evento de seguridad; sin una
 * política de retención crecería sin límite. Esta función elimina los
 * registros con `timestamp` anterior a la ventana de retención
 * (variable `AUDIT_LOG_RETENTION_DAYS`, por defecto 90 días).
 *
 * La invocan:
 *  - La ruta cron `GET /api/cron/cleanup-audit` (Vercel Cron Jobs).
 *  - El script operativo `scripts/cleanup-audit-logs.js` (cron del SO),
 *    que implementa la misma regla de forma autónoma.
 */

import { AuditDAO } from "@/lib/dao/repositories";
import { createLogger } from "@/lib/logger";

const log = createLogger("maintenance:audit-retention");

export interface AuditPurgeResult {
  retentionDays: number;
  cutoff: Date;
  deletedCount: number;
}

export function resolveRetentionDays(): number {
  const raw = Number(process.env.AUDIT_LOG_RETENTION_DAYS ?? 90);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 90;
}

/**
 * Elimina los registros de `audit_logs` más antiguos que la retención.
 * Devuelve cuántos documentos se eliminaron y la fecha de corte usada.
 */
export async function purgeOldAuditLogs(
  retentionDays: number = resolveRetentionDays()
): Promise<AuditPurgeResult> {
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
  const deletedCount = await AuditDAO.deleteLogsOlderThan(cutoff);

  const summary: AuditPurgeResult = {
    retentionDays,
    cutoff,
    deletedCount,
  };
  log.info("Purga de audit_logs ejecutada", {
    retentionDays,
    cutoff: cutoff.toISOString(),
    deletedCount: summary.deletedCount,
  });
  return summary;
}
