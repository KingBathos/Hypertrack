import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { UserDAO } from "@/lib/dao/repositories";
import { WorkoutDAO } from "@/lib/dao/repositories";

// ──────────────────────────────────────────────────
// GET /api/analytics/volume — Volumen de carga por día
//
// Aggregation Pipeline sobre workout_sessions:
// 1. Filtra por userId
// 2. $unwind exercises → $unwind sets
// 3. Calcula volumen por set (weight × reps)
// 4. $group por fecha (truncada a día) → suma volumen
// 5. Ordena cronológicamente (últimos 30 días)
// ──────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    // 1. Validar sesión
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    // 2. Resolver userId (vía DAO)
    const user = await UserDAO.findByPublicId(session.sub);

    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    // 3. Rango de fechas: últimos 30 días
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 30);

    // 4. Volumen por día (pipeline encapsulado en el DAO)
    const volumeData = await WorkoutDAO.aggregateDailyVolume(user._id, thirtyDaysAgo);

    return NextResponse.json({
      success: true,
      data: volumeData,
    });
  } catch (error) {
    console.error("[Analytics Volume API] Error:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
