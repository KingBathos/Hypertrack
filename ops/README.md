# Operaciones programadas de HyperTrack

Este directorio documenta los mecanismos automatizados de **mantenimiento y
monitoreo** que corren sobre el proyecto. Todos son reales y verificables:
cada mecanismo indica el archivo que lo implementa y cómo comprobarlo.

## 1. Respaldo de base de datos (diario)

| Aspecto | Detalle |
|---|---|
| Implementación | `scripts/backup.js` (driver oficial de MongoDB) |
| Qué hace | Exporta **todas** las colecciones a `backups/<BD>-<AAAAMMDD-HHmmss>/` en Extended JSON (mismo formato que la carpeta `Mongo/`), con un `manifest.json` de control |
| Programación | Cron del SO, 02:00 diario (`ops/crontab`) |
| Retención | `BACKUP_RETENTION_DAYS` (def. 14 días); las carpetas antiguas se eliminan al final de cada corrida |
| Ejecución manual | `npm run backup` |
| Verificación | Revisar la carpeta generada y su `manifest.json` (conteo por colección) |

## 2. Limpieza de registros de auditoría (semanal)

| Aspecto | Detalle |
|---|---|
| Regla | Elimina de `audit_logs` los registros con `timestamp` anterior a `AUDIT_LOG_RETENTION_DAYS` (def. 90 días) |
| Implementación (app) | `src/lib/maintenance/audit-retention.ts` → `purgeOldAuditLogs()` |
| Implementación (CLI) | `scripts/cleanup-audit-logs.js` (misma regla, autónomo) |
| Programación en Vercel | Cron Job semanal (domingos 03:00 UTC) declarado en `vercel.json`, que invoca `GET /api/cron/cleanup-audit` con el secreto `CRON_SECRET` |
| Programación autohospedada | Cron del SO, domingos 03:00 (`ops/crontab`) |
| Ejecución manual | `npm run maintenance:cleanup-audit` (acepta `--days=N`) |
| Verificación | La respuesta/log indica retención, fecha de corte y documentos eliminados |

## 3. Monitoreo de salud

| Aspecto | Detalle |
|---|---|
| Endpoint | `GET /api/health` → `{ status, uptimeSeconds, checks.database: { status, latencyMs } }` |
| Uso | Sondeo periódico (p. ej. el monitor de uptime de Vercel o un cron `curl`) y verificación post-despliegue |
| Logs | Logger estructurado JSON con niveles (`src/lib/logger.ts`, variable `LOG_LEVEL`); el arranque del servidor se registra vía `src/instrumentation.ts` |

## Variables de entorno involucradas

Ver `.env.example`: `LOG_LEVEL`, `CRON_SECRET`, `BACKUP_RETENTION_DAYS`,
`AUDIT_LOG_RETENTION_DAYS`.
