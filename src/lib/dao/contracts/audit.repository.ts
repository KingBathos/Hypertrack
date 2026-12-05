/**
 * src/lib/dao/contracts/audit.repository.ts
 *
 * Contrato del repositorio de auditoría (colección `audit_logs`).
 * Implementado por `AuditDAOImpl` en `src/lib/dao/audit.dao.ts`.
 */

import type { ObjectId } from "mongodb";
import type { AuditLogDocument } from "../audit.dao";
import type { IBaseRepository } from "./base.repository";

export interface IAuditRepository extends IBaseRepository<AuditLogDocument> {
  logAction(
    actorId: ObjectId | string,
    action: string,
    targetId: ObjectId | string,
    details?: Record<string, any>
  ): Promise<void>;
  getRecentLogs(limit?: number): Promise<AuditLogDocument[]>;
  deleteLogsOlderThan(cutoff: Date): Promise<number>;
  getLogsByActorOrTarget(
    identifier: string | ObjectId,
    limit?: number
  ): Promise<AuditLogDocument[]>;
}
