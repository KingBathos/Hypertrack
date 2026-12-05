/**
 * src/lib/dao/contracts/nutrition.repository.ts
 *
 * Contrato del repositorio de nutrición: planes nutricionales y
 * bitácora de comidas. Implementado por `NutritionDAOImpl`
 * en `src/lib/dao/nutrition.dao.ts`.
 */

import type { ObjectId } from "mongodb";
import type { NutritionPlanDocument, MealLogDocument } from "../../../types/nutrition";
import type { LogMealDTO, CreateNutritionPlanDTO } from "../nutrition.dao";
import type { IBaseRepository } from "./base.repository";

export interface INutritionRepository extends IBaseRepository<any> {
  // Planes nutricionales
  getActivePlanByClientId(clientId: ObjectId): Promise<NutritionPlanDocument | null>;
  findActivePlanByClientId(clientId: ObjectId): Promise<NutritionPlanDocument | null>;
  deactivateExistingPlans(clientId: ObjectId): Promise<void>;
  archiveActivePlans(clientId: ObjectId, updatedAt: Date): Promise<void>;
  createPlan(data: CreateNutritionPlanDTO): Promise<NutritionPlanDocument>;
  insertPlanDocument(planDoc: Record<string, any>): Promise<any>;
  countActivePlans(): Promise<number>;
  findActivePlansByClientIds(clientIds: ObjectId[]): Promise<any[]>;

  // Bitácora de comidas
  insertMealLog(mealData: LogMealDTO): Promise<any>;
  insertMealLogDocument(mealLogDoc: MealLogDocument): Promise<any>;
  getMealLogsForUser(userId: ObjectId, limit?: number): Promise<any[]>;
  getMealLogsForDateRange(userId: ObjectId, start: Date, end: Date): Promise<any[]>;
  findMealLogsByLoggedRange(userId: ObjectId, start: Date, end?: Date): Promise<any[]>;
  getRecentMealLogsByDate(userId: ObjectId, since: Date): Promise<any[]>;
  getMealLogsByIdentity(clientId: ObjectId, publicId: string): Promise<any[]>;
  aggregateMealCountsForClients(
    clientIds: ObjectId[],
    clientPublicIds: string[]
  ): Promise<any[]>;
  aggregateDailyNutritionMetrics(userId: ObjectId, start: Date, end: Date): Promise<any>;
}
