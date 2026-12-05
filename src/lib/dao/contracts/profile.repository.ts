/**
 * src/lib/dao/contracts/profile.repository.ts
 *
 * Contrato del repositorio de perfiles y mediciones corporales
 * (colecciones `profiles` y `body_measurements`).
 * Implementado por `ProfileDAOImpl` en `src/lib/dao/profile.dao.ts`.
 */

import type { ObjectId } from "mongodb";
import type { BodyMeasurementDTO } from "../profile.dao";
import type { IBaseRepository } from "./base.repository";

export interface IProfileRepository extends IBaseRepository<any> {
  findProfileByUserId(userId: ObjectId): Promise<any>;
  findProfileByPhone(phone: string): Promise<any>;
  insertProfile(profileDoc: any): Promise<any>;
  updatePhysicalMetrics(
    userId: ObjectId,
    metrics: { weightKg?: number; bodyFatPercentage?: number }
  ): Promise<any>;
  insertMeasurement(data: BodyMeasurementDTO): Promise<any>;
  incrementLifetimeVolumeAndXp(userId: ObjectId, volume: number, xp: number): Promise<any>;
  findLatestMeasurementWithCircumferences(userId: ObjectId): Promise<any>;
  getMeasurementHistoryByUserId(userId: ObjectId): Promise<any[]>;
  getLatestMeasurements(userId: ObjectId, limit?: number): Promise<any[]>;
}
