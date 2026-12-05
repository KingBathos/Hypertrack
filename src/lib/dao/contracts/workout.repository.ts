/**
 * src/lib/dao/contracts/workout.repository.ts
 *
 * Contrato del repositorio de entrenamiento: biblioteca de ejercicios,
 * programas, asignaciones, plantillas, sesiones y récords personales.
 * Implementado por `WorkoutDAOImpl` en `src/lib/dao/workout.dao.ts`.
 */

import type { ObjectId } from "mongodb";
import type { WeightUnit } from "../../../types/workout";
import type {
  CreateProgramDTO,
  WorkoutTemplateDTO,
  RecordWorkoutSessionDTO,
} from "../workout.dao";
import type { IBaseRepository } from "./base.repository";

export interface IWorkoutRepository extends IBaseRepository<any> {
  // Biblioteca de ejercicios
  getAllExercises(): Promise<any[]>;
  insertExercises(exercises: any[]): Promise<any>;
  addExercise(data: {
    publicId: string;
    name: string;
    primaryMuscle: string;
    mechanic: string;
    equipment: string;
    status?: string;
  }): Promise<any>;
  deleteExercise(publicId: string): Promise<any>;
  getAllExercisesSortedByCreation(): Promise<any[]>;

  // Programas de entrenamiento
  createTrainingProgram(data: CreateProgramDTO, publicId: string): Promise<any>;
  findProgramByPublicId(publicId: string): Promise<any>;
  findProgramById(id: ObjectId): Promise<any>;
  findProgramsByAuthor(authorId: ObjectId): Promise<any[]>;
  findProgramsByAuthorUnsorted(authorId: ObjectId): Promise<any[]>;

  // Asignación de programas
  completeActiveAssignments(clientId: ObjectId): Promise<any>;
  assignProgram(assignment: {
    publicId: string;
    clientId: ObjectId;
    coachId: ObjectId;
    programVersionId: ObjectId;
  }): Promise<any>;
  getActiveAssignment(clientId: ObjectId): Promise<any>;

  // Plantillas de atleta libre
  createWorkoutTemplate(data: WorkoutTemplateDTO, publicId: string): Promise<any>;
  getUserTemplates(clientId: ObjectId): Promise<any[]>;

  // Sesiones y récords personales
  insertWorkoutSession(sessionData: RecordWorkoutSessionDTO): Promise<any>;
  insertRawSession(doc: Record<string, any>): Promise<any>;
  updateSessionPrsCount(sessionId: ObjectId, prsCount: number): Promise<any>;
  getPersonalRecord(clientId: ObjectId, exerciseTrackingId: string): Promise<any>;
  upsertPersonalRecord(prDoc: {
    clientId: ObjectId;
    exerciseId: string;
    exerciseName: string;
    maxWeight: number;
    maxWeightReps: number;
    maxWeightUnit: WeightUnit;
    workoutSessionId: ObjectId;
  }): Promise<any>;
  getPersonalRecordsForClient(clientId: ObjectId): Promise<any[]>;
  getSessionsForClient(clientId: ObjectId, limit?: number): Promise<any[]>;
  pushCommentByPublicId(publicId: string, comment: Record<string, any>): Promise<number>;
  pushCommentByObjectId(id: ObjectId, comment: Record<string, any>): Promise<number>;
  findSessionComments(sessionRef: string): Promise<any>;
  getSessionsSince(clientId: ObjectId, since: Date): Promise<any[]>;
  getFullSessionHistory(clientId: ObjectId): Promise<any[]>;
  getSessionsByIdentity(clientId: ObjectId, publicId: string): Promise<any[]>;
  getRecentSessionsByIdentity(
    clientId: ObjectId,
    publicId: string,
    since: Date,
    limit?: number
  ): Promise<any[]>;
  getPersonalRecordsByIdentity(clientId: ObjectId, publicId: string): Promise<any[]>;
  findRecentSessionsForHistory(
    clientId: ObjectId,
    exerciseNames: string[] | null
  ): Promise<any[]>;

  // Rutinas del atleta (`workout_programs`)
  getUserWorkoutPrograms(clientId: string): Promise<any[]>;
  insertWorkoutProgram(doc: Record<string, any>): Promise<any>;
  updateWorkoutProgramStatus(id: ObjectId, clientId: string, status: string): Promise<any>;

  // Agregaciones analíticas
  getMaxHistoricalWeight(clientId: ObjectId, exerciseName: string): Promise<number>;
  getLastExerciseSession(clientId: ObjectId, exerciseName: string): Promise<any[]>;
  aggregatePRsByExercise(clientId: ObjectId): Promise<any[]>;
  aggregateDailyVolume(clientId: ObjectId, since: Date): Promise<any[]>;
  aggregateTotalCompletedKilos(): Promise<any[]>;
  aggregateCoachRosterMetrics(
    clients: Array<{ _id: ObjectId; publicId: string }>,
    since: Date
  ): Promise<any[]>;
  aggregateSessionVolume(clientId: ObjectId, start: Date, end: Date): Promise<any>;
}
