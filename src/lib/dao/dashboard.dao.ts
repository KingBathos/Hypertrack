/**
 * src/lib/dao/dashboard.dao.ts
 *
 * Data Access Object (DAO) para la colección `dashboard_cache`.
 * Encapsula la lectura y escritura del caché de métricas del dashboard
 * (estrategia cache-first con TTL de 1 hora aplicada por la ruta).
 */

import { ObjectId } from "mongodb";
import { BaseDAO } from "./base.dao";
import type { IDashboardRepository } from "./contracts/dashboard.repository";
import type { DashboardCacheDocument, CachePeriod } from "../../types/dashboard";

export interface DashboardCacheEntry {
  clientId: ObjectId;
  period: CachePeriod;
  startDate: Date;
  endDate: Date;
  trainingMetrics: NonNullable<DashboardCacheDocument["trainingMetrics"]>;
  nutritionMetrics: NonNullable<DashboardCacheDocument["nutritionMetrics"]>;
  calculatedAt: Date;
}

export class DashboardDAOImpl extends BaseDAO<DashboardCacheDocument> implements IDashboardRepository {
  constructor() {
    super("dashboard_cache");
  }

  /**
   * Obtiene la entrada de caché más reciente del cliente para un período.
   */
  async findLatestByClientAndPeriod(
    clientId: ObjectId,
    period: CachePeriod
  ): Promise<DashboardCacheDocument | null> {
    const coll = await this.getCollection();
    return coll.findOne({ clientId, period }, { sort: { calculatedAt: -1 } });
  }

  /**
   * Inserta o actualiza la entrada de caché del cliente para el período.
   */
  async upsertCacheEntry(entry: DashboardCacheEntry): Promise<void> {
    const coll = await this.getCollection();
    await coll.updateOne(
      { clientId: entry.clientId, period: entry.period },
      {
        $set: {
          clientId: entry.clientId,
          period: entry.period,
          startDate: entry.startDate,
          endDate: entry.endDate,
          trainingMetrics: entry.trainingMetrics,
          nutritionMetrics: entry.nutritionMetrics,
          calculatedAt: entry.calculatedAt,
        },
      },
      { upsert: true }
    );
  }
}
