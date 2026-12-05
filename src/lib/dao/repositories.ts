/**
 * src/lib/dao/repositories.ts
 *
 * RAÍZ DE COMPOSICIÓN (Composition Root) de la capa de persistencia.
 *
 * Es el ÚNICO punto del sistema donde se instancian las clases DAO
 * concretas y se vinculan a sus contratos (`src/lib/dao/contracts/`).
 * Las Server Actions, rutas API y páginas importan desde aquí y quedan
 * tipadas contra las interfaces `IxRepository` (DIP): dependen de la
 * abstracción, no de la implementación MongoDB.
 *
 * Para sustituir una implementación (p. ej. en pruebas) basta cambiar
 * la instancia entregada en este archivo.
 */

import type { IUserRepository } from "./contracts/user.repository";
import type { IWorkoutRepository } from "./contracts/workout.repository";
import type { INutritionRepository } from "./contracts/nutrition.repository";
import type { IProfileRepository } from "./contracts/profile.repository";
import type { IAuditRepository } from "./contracts/audit.repository";
import type { IDashboardRepository } from "./contracts/dashboard.repository";

import { UserDAOImpl } from "./user.dao";
import { WorkoutDAOImpl } from "./workout.dao";
import { NutritionDAOImpl } from "./nutrition.dao";
import { ProfileDAOImpl } from "./profile.dao";
import { AuditDAOImpl } from "./audit.dao";
import { DashboardDAOImpl } from "./dashboard.dao";

export const UserDAO: IUserRepository = new UserDAOImpl();
export const WorkoutDAO: IWorkoutRepository = new WorkoutDAOImpl();
export const NutritionDAO: INutritionRepository = new NutritionDAOImpl();
export const ProfileDAO: IProfileRepository = new ProfileDAOImpl();
export const AuditDAO: IAuditRepository = new AuditDAOImpl();
export const DashboardDAO: IDashboardRepository = new DashboardDAOImpl();

/** Mapa agregado de repositorios para consumidores que lo prefieran. */
export const repositories = {
  user: UserDAO,
  workout: WorkoutDAO,
  nutrition: NutritionDAO,
  profile: ProfileDAO,
  audit: AuditDAO,
  dashboard: DashboardDAO,
};

export type Repositories = typeof repositories;
