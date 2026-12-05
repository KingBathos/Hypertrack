import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { UserDAO } from "@/lib/dao/repositories";
import { WorkoutDAO } from "@/lib/dao/repositories";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    // Convertir el publicId del JWT al ObjectId real de la base de datos (vía DAO)
    const userDoc = await UserDAO.findByPublicId(session.sub);

    if (!userDoc) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    // PRs por ejercicio (pipeline encapsulado en el DAO)
    const prs = await WorkoutDAO.aggregatePRsByExercise(userDoc._id);

    return NextResponse.json({ prs }, { status: 200 });
  } catch (error) {
    console.error("GET /api/analytics/prs error:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
