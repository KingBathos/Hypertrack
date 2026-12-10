// ──────────────────────────────────────────────────
// Prueba de carga (sin dependencias) contra el despliegue.
//
// Uso:  npm run test:load
//       LOAD_BASE_URL=http://localhost:3000 npm run test:load
//       LOAD_CONCURRENCY=20 LOAD_DURATION_S=25 npm run test:load
//
// Golpea GET /api/health y GET /login con concurrencia moderada y
// reporta throughput, latencias p50/p95/p99 y tasa de errores.
// Pensada para el plan gratuito de producción: mide, no abusa.
// ──────────────────────────────────────────────────

const BASE = process.env.LOAD_BASE_URL ?? "https://hypertrack-zeta.vercel.app";
const CONCURRENCY = Number(process.env.LOAD_CONCURRENCY ?? 20);
const DURATION_MS = Number(process.env.LOAD_DURATION_S ?? 25) * 1000;
const ENDPOINTS = ["/api/health", "/login"];

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const index = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1
  );
  return sorted[Math.max(0, index)];
}

async function runEndpoint(path) {
  const latencies = [];
  let errors = 0;
  let completed = 0;
  const deadline = Date.now() + DURATION_MS;

  async function worker() {
    while (Date.now() < deadline) {
      const start = performance.now();
      try {
        const response = await fetch(`${BASE}${path}`, {
          headers: { "User-Agent": "hypertrack-load-test" },
        });
        await response.arrayBuffer(); // consumir el cuerpo completo
        latencies.push(performance.now() - start);
        if (response.status >= 400) errors += 1;
      } catch {
        latencies.push(performance.now() - start);
        errors += 1;
      }
      completed += 1;
    }
  }

  const startedAt = Date.now();
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const elapsedS = (Date.now() - startedAt) / 1000;

  latencies.sort((a, b) => a - b);
  return {
    path,
    requests: completed,
    errors,
    errorRatePct: completed ? (errors / completed) * 100 : 0,
    reqPerSec: completed / elapsedS,
    p50: percentile(latencies, 50),
    p95: percentile(latencies, 95),
    p99: percentile(latencies, 99),
    max: latencies[latencies.length - 1] ?? 0,
  };
}

console.log(
  `Carga contra ${BASE} — ${CONCURRENCY} conexiones concurrentes, ` +
    `${DURATION_MS / 1000} s por endpoint\n`
);

const results = [];
for (const path of ENDPOINTS) {
  const result = await runEndpoint(path);
  results.push(result);
  console.log(
    `GET ${result.path}\n` +
      `  peticiones: ${result.requests}  errores: ${result.errors} ` +
      `(${result.errorRatePct.toFixed(2)} %)\n` +
      `  throughput: ${result.reqPerSec.toFixed(1)} req/s\n` +
      `  latencia ms: p50 ${result.p50.toFixed(0)} · p95 ${result.p95.toFixed(0)} · ` +
      `p99 ${result.p99.toFixed(0)} · máx ${result.max.toFixed(0)}\n`
  );
}

console.log(JSON.stringify(results, null, 2));
