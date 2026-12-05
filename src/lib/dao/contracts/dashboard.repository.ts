/**
 * src/lib/dao/contracts/dashboard.repository.ts
 *
 * Contrato del repositorio de caché de métricas del dashboard
 * (colección `dashboard_cache`). Implementado por `DashboardDAOImpl`
 * en `src/lib/dao/dashboard.dao.ts`.
 */

import type { ObjectId } from "mongodb";
import type { DashboardCacheDocument, CachePeriod } from "../../../types/dashboard";
import type { DashboardCacheEntry } from "../dashboard.dao";
import type { IBaseRepository } from "./base.repository";

export interface IDashboardRepository extends IBaseRepository<DashboardCacheDocument> {
  findLatestByClientAndPeriod(
    clientId: ObjectId,
    period: CachePeriod
  ): Promise<DashboardCacheDocument | null>;
  upsertCacheEntry(entry: DashboardCacheEntry): Promise<void>;
}
