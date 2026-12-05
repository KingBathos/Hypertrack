/**
 * src/lib/dao/contracts/base.repository.ts
 *
 * Contrato base de repositorio (DIP): la superficie pública común que
 * `BaseDAO` expone y que todo repositorio del sistema garantiza.
 * Los consumidores dependen de estas interfaces, nunca de las clases
 * concretas; las instancias se entregan desde la raíz de composición
 * (`src/lib/dao/repositories.ts`).
 */

import type { Collection, Document, ObjectId } from "mongodb";

export interface IBaseRepository<T extends Document> {
  /** Colección MongoDB fuertemente tipada del repositorio. */
  getCollection(): Promise<Collection<T>>;

  /** Verifica la conectividad con MongoDB (comando `ping`). */
  pingDatabase(): Promise<void>;

  /** Conversión segura a ObjectId; `null` si el valor no es válido. */
  toObjectId(id: string | ObjectId): ObjectId | null;

  /** Conversión a ObjectId o error de validación de dominio. */
  requireObjectId(id: string | ObjectId, fieldName?: string): ObjectId;
}
