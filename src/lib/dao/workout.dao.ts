/**
 * src/lib/dao/workout.dao.ts
 *
 * Data Access Object (DAO) para el dominio de Entrenamiento.
 * Encapsula colecciones:
 * - `exercise_library`
 * - `training_programs`
 * - `program_assignments`
 * - `workout_templates`
 * - `workout_sessions`
 * - `personal_records`
 */

import { ObjectId } from "mongodb";
import { BaseDAO } from "./base.dao";
import type { IWorkoutRepository } from "./contracts/workout.repository";
import { calculateEpley1RM } from "../domain/biomechanics";
import type {
  WorkoutSessionDocument,
  PersonalRecordDocument,
  WorkoutTemplateDocument,
  ProgramAssignmentDocument,
  WeightUnit,
} from "../../types/workout";

export interface CreateProgramDTO {
  authorId: ObjectId;
  name: string;
  description?: string;
  goal?: string;
  level?: string;
  exercises: Array<{
    exerciseId?: string;
    exerciseName: string;
    targetSets: number;
    targetReps: number;
    targetRpe?: number;
    restSeconds?: number;
  }>;
}

export interface WorkoutTemplateDTO {
  clientId: ObjectId;
  name: string;
  notes?: string;
  exercises: Array<{
    exerciseId: string;
    exerciseName: string;
    targetSets: number;
    targetReps: string | number;
    targetRpe?: number;
    targetRestSeconds?: number;
  }>;
}

export interface RecordWorkoutSessionDTO {
  clientId: ObjectId;
  publicId: string;
  type: "FREE" | "PROGRAM";
  name: string;
  notes?: string;
  startedAt: Date;
  finishedAt: Date;
  durationMinutes: number;
  exercises: any[];
}

export class WorkoutDAOImpl extends BaseDAO<any> implements IWorkoutRepository {
  constructor() {
    super("workout_sessions");
  }

  // ─────────────────────────────────────────────
  // 1. Biblioteca de Ejercicios
  // ─────────────────────────────────────────────

  async getAllExercises() {
    const db = await this.getDatabase();
    return db.collection("exercise_library").find().toArray();
  }

  async insertExercises(exercises: any[]) {
    const db = await this.getDatabase();
    return db.collection("exercise_library").insertMany(exercises);
  }

  async addExercise(data: {
    publicId: string;
    name: string;
    primaryMuscle: string;
    mechanic: string;
    equipment: string;
    status?: string;
  }) {
    const db = await this.getDatabase();
    const now = new Date();
    return db.collection("exercise_library").insertOne({
      publicId: data.publicId,
      name: data.name,
      primaryMuscle: data.primaryMuscle,
      mechanic: data.mechanic,
      equipment: data.equipment,
      status: data.status || "ACTIVE",
      audit: { createdAt: now, updatedAt: now },
    });
  }

  async deleteExercise(publicId: string) {
    const db = await this.getDatabase();
    return db.collection("exercise_library").deleteOne({ publicId });
  }

  // ─────────────────────────────────────────────
  // 2. Programas de Entrenamiento
  // ─────────────────────────────────────────────

  async createTrainingProgram(data: CreateProgramDTO, publicId: string) {
    const db = await this.getDatabase();
    const now = new Date();
    const doc = {
      publicId,
      authorId: data.authorId,
      name: data.name,
      description: data.description || "Programa creado en portal",
      goal: data.goal || "HYPERTROPHY",
      level: data.level || "INTERMEDIATE",
      status: "ACTIVE",
      exercises: data.exercises.map((e, index) => ({
        order: index,
        exerciseId: e.exerciseId,
        exerciseName: e.exerciseName,
        targetSets: Number(e.targetSets) || 3,
        targetReps: Number(e.targetReps) || 10,
        targetRpe: Number(e.targetRpe) || 8,
        restSeconds: e.restSeconds || 90,
      })),
      audit: { createdAt: now, updatedAt: now, createdBy: data.authorId },
    };

    await db.collection("training_programs").insertOne(doc);
    return doc;
  }

  async findProgramByPublicId(publicId: string) {
    const db = await this.getDatabase();
    return db.collection("training_programs").findOne({ publicId });
  }

  async findProgramsByAuthor(authorId: ObjectId) {
    const db = await this.getDatabase();
    return db.collection("training_programs").find({ authorId }).sort({ "audit.createdAt": -1 }).toArray();
  }

  // ─────────────────────────────────────────────
  // 3. Asignación de Programas
  // ─────────────────────────────────────────────

  async completeActiveAssignments(clientId: ObjectId) {
    const db = await this.getDatabase();
    return db.collection("program_assignments").updateMany(
      { clientId, status: "ACTIVE" },
      { $set: { status: "COMPLETED", endDate: new Date() } }
    );
  }

  async assignProgram(assignment: {
    publicId: string;
    clientId: ObjectId;
    coachId: ObjectId;
    programVersionId: ObjectId;
  }) {
    const db = await this.getDatabase();
    const now = new Date();
    const doc: ProgramAssignmentDocument = {
      publicId: assignment.publicId,
      clientId: assignment.clientId,
      coachId: assignment.coachId,
      programVersionId: assignment.programVersionId,
      status: "ACTIVE",
      startDate: now,
      audit: {
        createdAt: now,
        createdBy: assignment.coachId,
        updatedAt: now,
      },
    };

    await db.collection("program_assignments").insertOne(doc as any);
    return doc;
  }

  async getActiveAssignment(clientId: ObjectId) {
    const db = await this.getDatabase();
    return db.collection("program_assignments").findOne({ clientId, status: "ACTIVE" });
  }

  // ─────────────────────────────────────────────
  // 4. Plantillas de Atleta Libre
  // ─────────────────────────────────────────────

  async createWorkoutTemplate(data: WorkoutTemplateDTO, publicId: string) {
    const db = await this.getDatabase();
    const now = new Date();
    const doc: WorkoutTemplateDocument = {
      publicId,
      clientId: data.clientId,
      name: data.name,
      notes: data.notes,
      exercises: data.exercises.map((e) => ({
        exerciseId: e.exerciseId,
        exerciseName: e.exerciseName,
        targetSets: Number(e.targetSets) || 3,
        targetReps: e.targetReps || "10",
        targetRpe: e.targetRpe ? Number(e.targetRpe) : undefined,
        targetRestSeconds: e.targetRestSeconds ? Number(e.targetRestSeconds) : 90,
      })),
      audit: { createdAt: now, updatedAt: now },
    };

    await db.collection("workout_templates").insertOne(doc as any);
    return doc;
  }

  async getUserTemplates(clientId: ObjectId) {
    const db = await this.getDatabase();
    return db
      .collection("workout_templates")
      .find({ clientId })
      .sort({ "audit.createdAt": -1 })
      .toArray();
  }

  // ─────────────────────────────────────────────
  // 5. Sesiones de Entrenamiento y Récords Personales (PRs)
  // ─────────────────────────────────────────────

  async insertWorkoutSession(sessionData: RecordWorkoutSessionDTO) {
    const db = await this.getDatabase();
    const doc = {
      ...sessionData,
      prsBroken: 0,
      metadata: { schemaVersion: 1, source: "web" },
      audit: { createdAt: new Date(), updatedAt: new Date() },
    };

    const result = await db.collection("workout_sessions").insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  async updateSessionPrsCount(sessionId: ObjectId, prsCount: number) {
    const db = await this.getDatabase();
    return db.collection("workout_sessions").updateOne(
      { _id: sessionId },
      { $set: { prsBroken: prsCount, "audit.updatedAt": new Date() } }
    );
  }

  async getPersonalRecord(clientId: ObjectId, exerciseTrackingId: string) {
    const db = await this.getDatabase();
    return db.collection("personal_records").findOne({
      clientId,
      $or: [{ exerciseId: exerciseTrackingId }, { exerciseName: exerciseTrackingId }],
    });
  }

  async upsertPersonalRecord(prDoc: {
    clientId: ObjectId;
    exerciseId: string;
    exerciseName: string;
    maxWeight: number;
    maxWeightReps: number;
    maxWeightUnit: WeightUnit;
    workoutSessionId: ObjectId;
  }) {
    const db = await this.getDatabase();
    // Guarda en la frontera de persistencia: maxWeight y maxWeightReps se
    // guardan SIEMPRE como números, venga el llamador que venga (un payload
    // de cliente sin validar llegó a guardar el peso como texto, ej. "11").
    const maxWeight = Number(prDoc.maxWeight);
    const maxWeightReps = Number(prDoc.maxWeightReps);
    const estimated1RM = calculateEpley1RM(maxWeight, maxWeightReps);
    const now = new Date();

    return db.collection("personal_records").updateOne(
      {
        clientId: prDoc.clientId,
        $or: [{ exerciseId: prDoc.exerciseId }, { exerciseName: prDoc.exerciseName }],
      },
      {
        $set: {
          clientId: prDoc.clientId,
          exerciseId: prDoc.exerciseId,
          exerciseName: prDoc.exerciseName,
          maxWeight,
          maxWeightReps,
          maxWeightUnit: prDoc.maxWeightUnit,
          estimated1RM,
          dateAchieved: now,
          workoutSessionId: prDoc.workoutSessionId,
          "audit.updatedAt": now,
        },
        $setOnInsert: {
          "audit.createdAt": now,
        },
      },
      { upsert: true }
    );
  }

  async getPersonalRecordsForClient(clientId: ObjectId) {
    const db = await this.getDatabase();
    return db
      .collection("personal_records")
      .find({ clientId })
      .sort({ maxWeight: -1 })
      .toArray();
  }

  async getSessionsForClient(clientId: ObjectId, limit: number = 20) {
    const db = await this.getDatabase();
    return db
      .collection("workout_sessions")
      .find({ clientId })
      .sort({ startedAt: -1 })
      .limit(limit)
      .toArray();
  }

  // ─────────────────────────────────────────────
  // 6. Consultas adicionales de biblioteca y programas
  // ─────────────────────────────────────────────

  async getAllExercisesSortedByCreation() {
    const db = await this.getDatabase();
    return db
      .collection("exercise_library")
      .find({})
      .sort({ "audit.createdAt": -1 })
      .toArray();
  }

  async findProgramById(id: ObjectId) {
    const db = await this.getDatabase();
    return db.collection("training_programs").findOne({ _id: id });
  }

  async findProgramsByAuthorUnsorted(authorId: ObjectId) {
    const db = await this.getDatabase();
    return db.collection("training_programs").find({ authorId }).toArray();
  }

  // ─────────────────────────────────────────────
  // 7. Rutinas del atleta (`workout_programs`)
  // ─────────────────────────────────────────────

  async getUserWorkoutPrograms(clientId: string) {
    const db = await this.getDatabase();
    return db
      .collection("workout_programs")
      .find({ clientId, status: { $ne: "ARCHIVED" } })
      .sort({ createdAt: -1 })
      .toArray();
  }

  async insertWorkoutProgram(doc: Record<string, any>) {
    const db = await this.getDatabase();
    return db.collection("workout_programs").insertOne(doc);
  }

  async updateWorkoutProgramStatus(id: ObjectId, clientId: string, status: string) {
    const db = await this.getDatabase();
    return db.collection("workout_programs").updateOne(
      { _id: id, clientId },
      { $set: { status, updatedAt: new Date() } }
    );
  }

  // ─────────────────────────────────────────────
  // 8. Sesiones: inserción de documentos completos,
  //    comentarios e historiales por identidad
  // ─────────────────────────────────────────────

  /**
   * Inserta un documento de sesión ya construido por el llamador
   * (rutas que arman el documento según su propio $jsonSchema).
   */
  async insertRawSession(doc: Record<string, any>) {
    const db = await this.getDatabase();
    return db.collection("workout_sessions").insertOne(doc as any);
  }

  async pushCommentByPublicId(publicId: string, comment: Record<string, any>) {
    const db = await this.getDatabase();
    const result = await db
      .collection("workout_sessions")
      .updateOne({ publicId }, { $push: { comments: comment } as any });
    return result.matchedCount;
  }

  async pushCommentByObjectId(id: ObjectId, comment: Record<string, any>) {
    const db = await this.getDatabase();
    const result = await db
      .collection("workout_sessions")
      .updateOne({ _id: id }, { $push: { comments: comment } as any });
    return result.matchedCount;
  }

  /**
   * Busca una sesión por su publicId o, si la referencia es un ObjectId
   * válido, también por su `_id`; proyecta solo los comentarios.
   */
  async findSessionComments(sessionRef: string) {
    const db = await this.getDatabase();
    const query = ObjectId.isValid(sessionRef)
      ? { $or: [{ publicId: sessionRef }, { _id: new ObjectId(sessionRef) }] }
      : { publicId: sessionRef };
    return db
      .collection("workout_sessions")
      .findOne(query, { projection: { comments: 1 } });
  }

  async getSessionsSince(clientId: ObjectId, since: Date) {
    const db = await this.getDatabase();
    return db
      .collection("workout_sessions")
      .find({ clientId, startedAt: { $gte: since } })
      .sort({ startedAt: -1 })
      .toArray();
  }

  async getFullSessionHistory(clientId: ObjectId) {
    const db = await this.getDatabase();
    return db
      .collection("workout_sessions")
      .find({ clientId })
      .sort({ finishedAt: -1 })
      .toArray();
  }

  /**
   * Sesiones asociadas a un atleta por ObjectId o por publicId
   * (las sesiones históricas pueden referenciar cualquiera de ambos).
   */
  async getSessionsByIdentity(clientId: ObjectId, publicId: string) {
    const db = await this.getDatabase();
    return db
      .collection("workout_sessions")
      .find({
        $or: [
          { clientId },
          { userId: publicId },
          { clientId: publicId as any },
        ],
      })
      .sort({ startedAt: -1, finishedAt: -1 })
      .toArray();
  }

  async getRecentSessionsByIdentity(
    clientId: ObjectId,
    publicId: string,
    since: Date,
    limit: number = 30
  ) {
    const db = await this.getDatabase();
    return db
      .collection("workout_sessions")
      .find({
        $or: [
          { clientId },
          { userId: publicId },
          { clientId: publicId as any },
        ],
        startedAt: { $gte: since },
      })
      .sort({ startedAt: -1 })
      .limit(limit)
      .toArray();
  }

  async getPersonalRecordsByIdentity(clientId: ObjectId, publicId: string) {
    const db = await this.getDatabase();
    return db
      .collection("personal_records")
      .find({
        $or: [{ clientId }, { userId: publicId }],
      })
      .sort({ dateAchieved: -1 })
      .toArray();
  }

  /**
   * Últimas sesiones del atleta para reconstruir su historial por ejercicio.
   * Si se indican nombres, filtra por coincidencia exacta (case-insensitive).
   */
  async findRecentSessionsForHistory(clientId: ObjectId, exerciseNames: string[] | null) {
    const db = await this.getDatabase();
    let query: any = { clientId };
    if (exerciseNames) {
      query = {
        ...query,
        "exercises.exerciseName": {
          $in: exerciseNames.map((n) => new RegExp(`^${n}$`, "i")),
        },
      };
    }
    return db
      .collection("workout_sessions")
      .find(query)
      .sort({ startedAt: -1 })
      .limit(10)
      .toArray();
  }

  // ─────────────────────────────────────────────
  // 9. Agregaciones analíticas
  // ─────────────────────────────────────────────

  /** Máximo peso histórico del atleta en un ejercicio (base del cálculo de PRs). */
  async getMaxHistoricalWeight(clientId: ObjectId, exerciseName: string): Promise<number> {
    const db = await this.getDatabase();
    const result = await db
      .collection("workout_sessions")
      .aggregate([
        { $match: { clientId } },
        { $unwind: "$exercises" },
        { $match: { "exercises.exerciseName": { $regex: new RegExp(`^${exerciseName}$`, "i") } } },
        { $unwind: "$exercises.sets" },
        { $group: { _id: null, maxWeight: { $max: "$exercises.sets.weight" } } },
      ])
      .toArray();
    return result.length > 0 ? result[0].maxWeight : 0;
  }

  /**
   * Última sesión en la que el atleta realizó un ejercicio
   * (base de la progresión automática de cargas).
   */
  async getLastExerciseSession(clientId: ObjectId, exerciseName: string) {
    const db = await this.getDatabase();
    return db
      .collection("workout_sessions")
      .aggregate([
        { $match: { clientId } },
        { $sort: { startedAt: -1 } },
        { $unwind: "$exercises" },
        { $match: { "exercises.exerciseName": { $regex: new RegExp(`^${exerciseName}$`, "i") } } },
        { $limit: 1 },
      ])
      .toArray();
  }

  /** PRs agrupados por ejercicio a partir de los sets marcados `isPR`. */
  async aggregatePRsByExercise(clientId: ObjectId) {
    const db = await this.getDatabase();
    const pipeline = [
      { $match: { clientId } },
      { $unwind: "$exercises" },
      { $unwind: "$exercises.sets" },
      { $match: { "exercises.sets.isPR": true } },
      {
        $group: {
          _id: "$exercises.exerciseName",
          maxWeight: { $max: "$exercises.sets.weight" },
          lastPRDate: { $max: "$startedAt" },
        },
      },
      { $sort: { lastPRDate: -1 } },
    ];
    return db.collection("workout_sessions").aggregate(pipeline).toArray();
  }

  /** Volumen de carga agregado por día desde una fecha. */
  async aggregateDailyVolume(clientId: ObjectId, since: Date) {
    const db = await this.getDatabase();
    const pipeline = [
      {
        $match: {
          clientId,
          startedAt: { $gte: since },
        },
      },
      { $unwind: "$exercises" },
      { $unwind: "$exercises.sets" },
      {
        $project: {
          date: {
            $dateToString: { format: "%Y-%m-%d", date: "$startedAt" },
          },
          volume: {
            $multiply: ["$exercises.sets.weight", "$exercises.sets.reps"],
          },
        },
      },
      {
        $group: {
          _id: "$date",
          totalVolume: { $sum: "$volume" },
          totalSets: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: "$_id",
          volume: { $round: ["$totalVolume", 0] },
          sets: "$totalSets",
        },
      },
    ];
    return db.collection("workout_sessions").aggregate(pipeline).toArray();
  }

  /** Total de kilos levantados en sets completados (métrica global de admin). */
  async aggregateTotalCompletedKilos() {
    const db = await this.getDatabase();
    return db
      .collection("workout_sessions")
      .aggregate([
        { $unwind: "$exercises" },
        { $unwind: "$exercises.sets" },
        { $match: { "exercises.sets.completed": true } },
        {
          $group: {
            _id: null,
            totalKilos: {
              $sum: { $multiply: ["$exercises.sets.weight", "$exercises.sets.reps"] },
            },
          },
        },
      ])
      .toArray();
  }

  /**
   * Métricas del roster de un coach: volumen y 1RM estimados por cliente
   * en la ventana indicada, aceptando referencias por ObjectId o publicId.
   */
  async aggregateCoachRosterMetrics(
    clients: Array<{ _id: ObjectId; publicId: string }>,
    since: Date
  ) {
    const db = await this.getDatabase();
    const clientObjectIds = clients.map((c) => c._id);
    const clientPublicIds = clients.map((c) => c.publicId);
    return db
      .collection("workout_sessions")
      .aggregate([
        {
          $match: {
            $or: [
              { clientId: { $in: clientObjectIds } },
              { clientId: { $in: clientPublicIds } },
              { userId: { $in: clientPublicIds } },
            ],
            startedAt: { $gte: since },
          },
        },
        { $unwind: "$exercises" },
        { $unwind: "$exercises.sets" },
        { $match: { "exercises.sets.completed": true } },
        {
          $group: {
            _id: {
              $ifNull: ["$userId", { $toString: "$clientId" }],
            },
            totalVolume: {
              $sum: { $multiply: ["$exercises.sets.weight", "$exercises.sets.reps"] },
            },
            bench1RM: {
              $max: {
                $cond: [
                  {
                    $or: [
                      { $eq: ["$exercises.name", "Press de Banca"] },
                      { $eq: ["$exercises.exerciseName", "Press de Banca"] },
                    ],
                  },
                  {
                    $multiply: [
                      "$exercises.sets.weight",
                      { $add: [1, { $divide: ["$exercises.sets.reps", 30] }] },
                    ],
                  },
                  0,
                ],
              },
            },
            squat1RM: {
              $max: {
                $cond: [
                  {
                    $or: [
                      { $eq: ["$exercises.name", "Sentadilla"] },
                      { $eq: ["$exercises.exerciseName", "Sentadilla"] },
                    ],
                  },
                  {
                    $multiply: [
                      "$exercises.sets.weight",
                      { $add: [1, { $divide: ["$exercises.sets.reps", 30] }] },
                    ],
                  },
                  0,
                ],
              },
            },
            deadlift1RM: {
              $max: {
                $cond: [
                  {
                    $or: [
                      { $eq: ["$exercises.name", "Peso Muerto"] },
                      { $eq: ["$exercises.exerciseName", "Peso Muerto"] },
                    ],
                  },
                  {
                    $multiply: [
                      "$exercises.sets.weight",
                      { $add: [1, { $divide: ["$exercises.sets.reps", 30] }] },
                    ],
                  },
                  0,
                ],
              },
            },
          },
        },
      ])
      .toArray();
  }

  /**
   * Volumen total y conteo de sesiones de un atleta en un rango de fechas
   * (métricas de entrenamiento del dashboard). Devuelve la fila agregada
   * o `null` si no hay sesiones en el rango.
   */
  async aggregateSessionVolume(clientId: ObjectId, start: Date, end: Date) {
    const db = await this.getDatabase();
    const pipeline = [
      { $match: { clientId, startedAt: { $gte: start, $lte: end } } },
      {
        $project: {
          sessionVolume: {
            $sum: {
              $map: {
                input: { $ifNull: ["$exercises", []] },
                as: "ex",
                in: {
                  $sum: {
                    $map: {
                      input: { $ifNull: ["$$ex.sets", []] },
                      as: "s",
                      in: {
                        $multiply: [
                          { $ifNull: ["$$s.weight", 0] },
                          { $ifNull: ["$$s.reps", 0] },
                        ],
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          workoutsCompleted: { $sum: 1 },
          totalVolumeKg: { $sum: "$sessionVolume" },
        },
      },
    ];
    const results = await db
      .collection("workout_sessions")
      .aggregate(pipeline)
      .toArray();
    return results.length ? results[0] : null;
  }
}
