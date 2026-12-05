import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { WorkoutDAO } from "@/lib/dao/repositories";
import { ObjectId } from "mongodb";
import { commentSchema } from "@/lib/schemas/comment.schema";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { id: sessionId } = await params;
    
    const body = await request.json();
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos", details: parsed.error.format() }, { status: 400 });
    }

    const newComment = {
      _id: new ObjectId(),
      authorPublicId: session.sub,
      role: session.role || "USER",
      text: parsed.data.text,
      createdAt: new Date(),
    };

    // Agregar el comentario a la sesión (vía DAO). Intentamos primero por publicId.
    const matchedByPublicId = await WorkoutDAO.pushCommentByPublicId(sessionId, newComment);

    if (matchedByPublicId === 0) {
      // Fallback a ObjectId por si el frontend mandó el _id de Mongo
      if (ObjectId.isValid(sessionId)) {
        const matchedById = await WorkoutDAO.pushCommentByObjectId(new ObjectId(sessionId), newComment);
        if (matchedById === 0) {
           return NextResponse.json({ error: "Sesión de entrenamiento no encontrada" }, { status: 404 });
        }
      } else {
        return NextResponse.json({ error: "Sesión de entrenamiento no encontrada" }, { status: 404 });
      }
    }

    return NextResponse.json({ message: "Comentario publicado exitosamente", comment: newComment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/workouts/[id]/comments error:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const { id: sessionId } = await params;

    const workoutSession = await WorkoutDAO.findSessionComments(sessionId);

    if (!workoutSession) {
      return NextResponse.json({ error: "Sesión no encontrada" }, { status: 404 });
    }

    return NextResponse.json({ comments: workoutSession.comments || [] }, { status: 200 });
  } catch (error) {
    console.error("GET /api/workouts/[id]/comments error:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
