import { ObjectId } from "mongodb";
import { WorkoutDAO } from "../dao/repositories";

export async function calculateAndMarkPRs(userId: ObjectId, exercises: any[]) {
  const enrichedExercises = [];
  let prsBroken = 0;

  for (const ex of exercises) {
    const exName = ex.exerciseName.trim();

    // Buscar el máximo peso levantado por este usuario para este ejercicio en la historia (vía DAO)
    const maxHistoricalWeight = await WorkoutDAO.getMaxHistoricalWeight(userId, exName);
    
    // NOTA: Para no romper múltiples PRs en el mismo ejercicio en una sola sesión (si hace 3 sets subiendo peso),
    // Llevaremos cuenta del nuevo max local.
    let currentLocalMax = maxHistoricalWeight;

    const enrichedSets = ex.sets.map((set: any) => {
      // Es un PR si el peso actual es mayor que el máximo histórico conocido hasta este set
      const isPR = set.weight > currentLocalMax && set.weight > 0;
      
      if (isPR) {
        prsBroken++;
        currentLocalMax = set.weight; // Actualizar para que los siguientes sets comparen contra este nuevo PR
      }
      
      return {
        ...set,
        isPR
      };
    });

    enrichedExercises.push({
      ...ex,
      sets: enrichedSets
    });
  }

  return { enrichedExercises, prsBroken };
}
