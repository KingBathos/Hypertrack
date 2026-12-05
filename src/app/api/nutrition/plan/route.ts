import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { UserDAO } from "@/lib/dao/repositories";
import { NutritionDAO } from "@/lib/dao/repositories";
import { generatePublicId } from "@/lib/utils/id";
import { nutritionPlanSchema } from "@/lib/schemas/nutrition.schema";

// ──────────────────────────────────────────────────
// GET /api/nutrition/plan — Obtiene el plan activo
// ──────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const user = await UserDAO.findByPublicId(session.sub);

    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    const plan = await NutritionDAO.findActivePlanByClientId(user._id);

    if (!plan) {
      return NextResponse.json({ data: null });
    }

    return NextResponse.json({
      success: true,
      data: {
        publicId: plan.publicId,
        status: plan.status,
        dailyTargets: plan.dailyTargets,
        startDate: plan.startDate.toISOString(),
        audit: {
          createdAt: plan.audit.createdAt.toISOString(),
          updatedAt: plan.audit.updatedAt.toISOString(),
        },
      },
    });
  } catch (error) {
    console.error("[Nutrition Plan API GET] Error:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// ──────────────────────────────────────────────────
// POST /api/nutrition/plan — Crea o actualiza el plan
// ──────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = await request.json();
    const result = nutritionPlanSchema.safeParse(body);
    
    if (!result.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: result.error.format() },
        { status: 400 }
      );
    }
    
    const data = result.data;

    const user = await UserDAO.findByPublicId(session.sub);

    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    // El DAO inactiva cualquier plan anterior y crea el nuevo plan
    const newPlan = await NutritionDAO.createPlan({
      publicId: generatePublicId("nut"),
      clientId: user._id,
      authorId: user._id,
      dailyCalories: data.dailyCalories,
      proteinGrams: data.macros.protein,
      carbsGrams: data.macros.carbs,
      fatsGrams: data.macros.fats,
    });

    return NextResponse.json({
      success: true,
      data: {
        publicId: newPlan.publicId,
      },
    }, { status: 201 });

  } catch (error) {
    console.error("[Nutrition Plan API POST] Error:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
