/**
 * src/lib/dao/contracts/user.repository.ts
 *
 * Contrato del repositorio de usuarios e identidad (colección `users`).
 * Implementado por `UserDAOImpl` en `src/lib/dao/user.dao.ts`.
 */

import type { ObjectId } from "mongodb";
import type { UserDocument } from "../../../types/user";
import type { IBaseRepository } from "./base.repository";

export interface IUserRepository extends IBaseRepository<UserDocument> {
  findByPublicId(publicId: string): Promise<UserDocument | null>;
  findById(id: string | ObjectId): Promise<UserDocument | null>;
  findByNormalizedEmail(email: string): Promise<UserDocument | null>;
  findAthletesByCoachPublicId(coachPublicId: string): Promise<UserDocument[]>;
  findAthletesByNutritionistPublicId(nutritionistPublicId: string): Promise<UserDocument[]>;
  assignCoachToAthlete(athletePublicId: string, coachPublicId: string): Promise<boolean>;
  assignNutritionistToAthlete(athletePublicId: string, nutritionistPublicId: string): Promise<boolean>;
  linkProfessional(
    userId: ObjectId,
    field: "coachId" | "nutritionistId",
    professionalPublicId: string
  ): Promise<boolean>;
  unlinkProfessional(userId: ObjectId, field: "coachId" | "nutritionistId"): Promise<boolean>;
  updateRole(
    publicId: string,
    newRole: "USER" | "COACH" | "NUTRITIONIST" | "ADMIN"
  ): Promise<boolean>;
  findAuthByNormalizedEmail(email: string): Promise<UserDocument | null>;
  existsByNormalizedEmail(email: string): Promise<boolean>;
  createUser(userDocument: Omit<UserDocument, "_id">): Promise<ObjectId>;
  countByRole(role: UserDocument["role"]): Promise<number>;
  findAllSortedByCreatedAt(): Promise<UserDocument[]>;
  incrementFailedLoginAttempts(publicId: string, maxAttempts?: number): Promise<void>;
  recordSuccessfulLogin(publicId: string): Promise<void>;
}
