import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { WorkoutDAO } from "@/lib/dao/repositories";
import { workoutProgramSchema } from "@/lib/schemas/routine.schema";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    // Obtener todas las rutinas del usuario, excepto las ARCHIVED (vía DAO)
    const routines = await WorkoutDAO.getUserWorkoutPrograms(session.sub);

    return NextResponse.json({ routines }, { status: 200 });
  } catch (error) {
    console.error("GET /api/routines error:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const body = await request.json();
    
    // Forzar authorId y clientId al usuario actual
    const payload = {
      ...body,
      authorId: session.sub,
      clientId: session.sub,
    };

    const parsed = workoutProgramSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos", details: parsed.error.format() }, { status: 400 });
    }

    const doc = {
      ...parsed.data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await WorkoutDAO.insertWorkoutProgram(doc);

    return NextResponse.json({ id: result.insertedId, message: "Rutina creada exitosamente" }, { status: 201 });
  } catch (error) {
    console.error("POST /api/routines error:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
