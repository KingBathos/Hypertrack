/**
 * scripts/backup.js
 *
 * Respaldo completo de la base de datos de HyperTrack.
 *
 * Exporta TODAS las colecciones de MongoDB a archivos JSON en formato
 * Extended JSON canónico (el mismo formato de la carpeta `Mongo/` del
 * repositorio, compatible con `mongoimport --jsonArray`), dentro de una
 * carpeta con fecha:  backups/<BD>-<AAAAMMDD-HHmmss>/
 *
 * Al finalizar escribe un `manifest.json` con el detalle por colección
 * (documentos y tamaño) y aplica la política de retención: elimina las
 * carpetas de respaldo más antiguas que `BACKUP_RETENTION_DAYS`
 * (por defecto 14 días).
 *
 * Uso manual:        npm run backup
 * Uso programado:    ver ops/crontab (cron del sistema operativo)
 *
 * Requiere MONGODB_URI y MONGODB_DB en .env.local (ver .env.example).
 */

const fs = require("fs");
const path = require("path");
const { MongoClient, BSON } = require("mongodb");
const { EJSON } = BSON;
require("dotenv").config({ path: ".env.local" });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;
const retentionDays = Number(process.env.BACKUP_RETENTION_DAYS ?? 14);

if (!uri || !dbName) {
  console.error("[backup] Faltan MONGODB_URI o MONGODB_DB en .env.local");
  process.exit(1);
}

function stamp(date) {
  const p = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}` +
    `-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`
  );
}

/** Elimina carpetas de respaldo que superan la ventana de retención. */
function pruneOldBackups(backupsRoot, now) {
  if (!Number.isFinite(retentionDays) || retentionDays <= 0) return 0;
  const cutoffMs = now.getTime() - retentionDays * 24 * 60 * 60 * 1000;
  let removed = 0;
  for (const entry of fs.readdirSync(backupsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(backupsRoot, entry.name);
    if (fs.statSync(full).mtimeMs < cutoffMs) {
      fs.rmSync(full, { recursive: true, force: true });
      removed += 1;
      console.log(`[backup] Retención: eliminado respaldo antiguo ${entry.name}`);
    }
  }
  return removed;
}

async function run() {
  const started = new Date();
  const backupsRoot = path.join(__dirname, "..", "backups");
  const targetDir = path.join(backupsRoot, `${dbName}-${stamp(started)}`);
  fs.mkdirSync(targetDir, { recursive: true });

  const client = new MongoClient(uri);
  const manifest = {
    database: dbName,
    createdAt: started.toISOString(),
    collections: [],
    totalDocuments: 0,
  };

  try {
    await client.connect();
    const db = client.db(dbName);
    const collections = await db.listCollections().toArray();
    console.log(
      `[backup] Exportando ${collections.length} colecciones de "${dbName}" → ${path.relative(process.cwd(), targetDir)}`
    );

    for (const { name } of collections) {
      const docs = await db.collection(name).find({}).toArray();
      const fileName = `${dbName}.${name}.json`;
      const serialized = EJSON.stringify(docs, { relaxed: false }, 2);
      fs.writeFileSync(path.join(targetDir, fileName), serialized);
      manifest.collections.push({
        name,
        documents: docs.length,
        file: fileName,
        bytes: Buffer.byteLength(serialized),
      });
      manifest.totalDocuments += docs.length;
      console.log(`[backup]   ${name}: ${docs.length} documentos`);
    }

    fs.writeFileSync(
      path.join(targetDir, "manifest.json"),
      JSON.stringify(manifest, null, 2)
    );

    const pruned = pruneOldBackups(backupsRoot, new Date());
    console.log(
      `[backup] OK — ${manifest.collections.length} colecciones, ${manifest.totalDocuments} documentos, ` +
        `${pruned} respaldos antiguos eliminados (retención ${retentionDays} días).`
    );
  } catch (error) {
    console.error("[backup] ERROR:", error);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

run();
