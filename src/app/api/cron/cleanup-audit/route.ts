import { NextResponse } from "next/server";
import { purgeOldAuditLogs } from "@/lib/maintenance/audit-retention";
import { createLogger } from "@/lib/logger";

// ──────────────────────────────────────────────────
// GET /api/cron/cleanup-audit
// Tarea programada (Vercel Cron Jobs, ver vercel.json): purga los
// registros de auditoría que superan la ventana de retención.
// Protegida con el secreto CRON_SECRET que Vercel envía como
// `Authorization: Bearer <CRON_SECRET>` en cada invocación.
// ──────────────────────────────────────────────────

export const dynamic = "force-dynamic";

const log = createLogger("cron:cleanup-audit");

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    log.error("CRON_SECRET no está configurado; tarea rechazada");
    return NextResponse.json(
      { success: false, error: { code: "CRON_NOT_CONFIGURED", message: "CRON_SECRET no configurado." } },
      { status: 500 }
    );
  }

  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    log.warn("Invocación cron sin autorización válida");
    return NextResponse.json(
      { success: false, error: { code: "UNAUTHORIZED", message: "No autorizado." } },
      { status: 401 }
    );
  }

  try {
    const result = await purgeOldAuditLogs();
    return NextResponse.json({
      success: true,
      data: {
        retentionDays: result.retentionDays,
        cutoff: result.cutoff.toISOString(),
        deletedCount: result.deletedCount,
      },
    });
  } catch (error) {
    log.error("La purga de audit_logs falló", { error });
    return NextResponse.json(
      { success: false, error: { code: "CLEANUP_FAILED", message: "La tarea de limpieza falló." } },
      { status: 500 }
    );
  }
}
