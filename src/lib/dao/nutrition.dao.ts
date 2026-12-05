/**
 * src/lib/dao/nutrition.dao.ts
 *
 * Data Access Object (DAO) para el dominio de Nutrición.
 * Encapsula colecciones:
 * - `nutrition_plans`
 * - `meal_logs`
 */

import { ObjectId } from "mongodb";
import { BaseDAO } from "./base.dao";
import type { INutritionRepository } from "./contracts/nutrition.repository";
import type { NutritionPlanDocument, MealLogDocument } from "../../types/nutrition";

export interface LogMealDTO {
  userId: ObjectId;
  mealType: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  loggedAt?: Date;
}

export interface CreateNutritionPlanDTO {
  publicId: string;
  clientId: ObjectId;
  authorId: ObjectId;
  dailyCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatsGrams: number;
}

export class NutritionDAOImpl extends BaseDAO<any> implements INutritionRepository {
  constructor() {
    super("nutrition_plans");
  }

  // ─────────────────────────────────────────────
  // 1. Planes Nutricionales
  // ─────────────────────────────────────────────

  async getActivePlanByClientId(clientId: ObjectId): Promise<NutritionPlanDocument | null> {
    const db = await this.getDatabase();
    return db.collection<NutritionPlanDocument>("nutrition_plans").findOne(
      { clientId, status: "ACTIVE" },
      { sort: { "audit.createdAt": -1 } }
    );
  }

  async deactivateExistingPlans(clientId: ObjectId): Promise<void> {
    const db = await this.getDatabase();
    await db.collection("nutrition_plans").updateMany(
      { clientId, status: "ACTIVE" },
      { $set: { status: "CANCELLED", "audit.updatedAt": new Date() } }
    );
  }

  async createPlan(data: CreateNutritionPlanDTO): Promise<NutritionPlanDocument> {
    const db = await this.getDatabase();
    await this.deactivateExistingPlans(data.clientId);

    const now = new Date();
    const doc: NutritionPlanDocument = {
      publicId: data.publicId,
      clientId: data.clientId,
      status: "ACTIVE",
      dailyTargets: {
        calories: Number(data.dailyCalories),
        proteinGrams: Number(data.proteinGrams),
        carbsGrams: Number(data.carbsGrams),
        fatsGrams: Number(data.fatsGrams),
      },
      startDate: now,
      audit: {
        createdAt: now,
        updatedAt: now,
        createdBy: data.authorId,
      },
    };

    await db.collection("nutrition_plans").insertOne(doc as any);
    return doc;
  }

  // ─────────────────────────────────────────────
  // 2. Bitácora de Comidas (Meal Logs)
  // ─────────────────────────────────────────────

  async insertMealLog(mealData: LogMealDTO) {
    const db = await this.getDatabase();
    const doc = {
      ...mealData,
      loggedAt: mealData.loggedAt || new Date(),
    };
    return db.collection("meal_logs").insertOne(doc as any);
  }

  async getMealLogsForUser(userId: ObjectId, limit: number = 50) {
    const db = await this.getDatabase();
    return db
      .collection("meal_logs")
      .find({ userId })
      .sort({ loggedAt: -1 })
      .limit(limit)
      .toArray();
  }

  async getMealLogsForDateRange(userId: ObjectId, start: Date, end: Date) {
    const db = await this.getDatabase();
    return db
      .collection("meal_logs")
      .find({
        userId,
        loggedAt: { $gte: start, $lte: end },
      })
      .sort({ loggedAt: 1 })
      .toArray();
  }

  // ─────────────────────────────────────────────
  // 3. Planes: variantes de consulta e inserción
  // ─────────────────────────────────────────────

  /**
   * Plan activo del cliente sin ordenamiento (primer documento natural),
   * equivalente a la consulta histórica de las rutas y páginas.
   */
  async findActivePlanByClientId(clientId: ObjectId): Promise<NutritionPlanDocument | null> {
    const db = await this.getDatabase();
    return db
      .collection<NutritionPlanDocument>("nutrition_plans")
      .findOne({ clientId, status: "ACTIVE" });
  }

  /** Conteo global de planes activos (métrica de administración). */
  async countActivePlans(): Promise<number> {
    const db = await this.getDatabase();
    return db.collection("nutrition_plans").countDocuments({ status: "ACTIVE" });
  }

  /** Planes activos de un conjunto de clientes (roster del nutricionista). */
  async findActivePlansByClientIds(clientIds: ObjectId[]) {
    const db = await this.getDatabase();
    return db
      .collection("nutrition_plans")
      .find({ clientId: { $in: clientIds }, status: "ACTIVE" })
      .toArray();
  }

  /**
   * Archiva (status `ARCHIVED`) los planes activos del cliente.
   * Lo usa el flujo del nutricionista al asignar un nuevo protocolo.
   */
  async archiveActivePlans(clientId: ObjectId, updatedAt: Date): Promise<void> {
    const db = await this.getDatabase();
    await db.collection("nutrition_plans").updateMany(
      { clientId, status: "ACTIVE" },
      { $set: { status: "ARCHIVED", "audit.updatedAt": updatedAt } }
    );
  }

  /**
   * Inserta un documento de plan ya construido por el llamador
   * (flujos con forma propia, p. ej. `targets` del portal del nutricionista).
   */
  async insertPlanDocument(planDoc: Record<string, any>) {
    const db = await this.getDatabase();
    return db.collection("nutrition_plans").insertOne(planDoc as any);
  }

  // ─────────────────────────────────────────────
  // 4. Bitácora de comidas: variantes de consulta
  // ─────────────────────────────────────────────

  /**
   * Inserta un documento de comida ya construido por el llamador
   * (ruta de registro que arma el documento según su $jsonSchema).
   */
  async insertMealLogDocument(mealLogDoc: MealLogDocument) {
    const db = await this.getDatabase();
    return db.collection<MealLogDocument>("meal_logs").insertOne(mealLogDoc);
  }

  /**
   * Comidas del usuario por `loggedAt` dentro de un rango, sin ordenamiento.
   * Si no se indica `end`, devuelve desde `start` en adelante.
   */
  async findMealLogsByLoggedRange(userId: ObjectId, start: Date, end?: Date) {
    const db = await this.getDatabase();
    const loggedAt = end
      ? { $gte: start, $lte: end }
      : { $gte: start };
    return db.collection("meal_logs").find({ userId, loggedAt }).toArray();
  }

  /**
   * Comidas recientes del usuario según el campo `date`
   * (página de nutrición del atleta), más recientes primero.
   */
  async getRecentMealLogsByDate(userId: ObjectId, since: Date) {
    const db = await this.getDatabase();
    return db
      .collection<MealLogDocument>("meal_logs")
      .find({ userId, date: { $gte: since } })
      .sort({ date: -1 })
      .toArray();
  }

  /**
   * Historial completo de comidas de un atleta, referenciado por su
   * ObjectId o su publicId (el historial persiste entre profesionales).
   */
  async getMealLogsByIdentity(clientId: ObjectId, publicId: string) {
    const db = await this.getDatabase();
    return db
      .collection("meal_logs")
      .find({
        $or: [
          { userId: clientId },
          { userId: publicId as any },
          { clientId },
          { clientId: publicId as any },
        ],
      })
      .sort({ date: -1, loggedAt: -1, "audit.createdAt": -1 })
      .toArray();
  }

  /** Conteo de comidas agrupado por cliente (roster del nutricionista). */
  async aggregateMealCountsForClients(clientIds: ObjectId[], clientPublicIds: string[]) {
    const db = await this.getDatabase();
    return db
      .collection("meal_logs")
      .aggregate([
        {
          $match: {
            $or: [
              { userId: { $in: clientIds } },
              { userId: { $in: clientPublicIds } },
              { clientId: { $in: clientIds } },
              { clientId: { $in: clientPublicIds } },
            ],
          },
        },
        {
          $group: {
            _id: { $ifNull: ["$userId", "$clientId"] },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray();
  }

  /**
   * Métricas nutricionales del dashboard agregadas desde `meal_logs`
   * (la colección real de registros): días con registro y promedio de
   * calorías diarias en el rango. Agrupa primero por día para que el
   * promedio sea sobre totales diarios, igual que la métrica original.
   * Devuelve `null` si no hay registros en el rango.
   */
  async aggregateDailyNutritionMetrics(userId: ObjectId, start: Date, end: Date) {
    const db = await this.getDatabase();
    const pipeline = [
      {
        $match: {
          userId,
          $or: [
            { loggedAt: { $gte: start, $lte: end } },
            { date: { $gte: start, $lte: end } },
          ],
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: { $ifNull: ["$loggedAt", "$date"] },
            },
          },
          dailyCalories: { $sum: "$calories" },
        },
      },
      {
        $group: {
          _id: null,
          daysLogged: { $sum: 1 },
          avgCalories: { $avg: "$dailyCalories" },
        },
      },
    ];
    const results = await db.collection("meal_logs").aggregate(pipeline).toArray();
    return results.length ? results[0] : null;
  }
}
