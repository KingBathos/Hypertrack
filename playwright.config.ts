import { defineConfig, devices } from "@playwright/test";

// ──────────────────────────────────────────────────
// Pruebas E2E (Playwright) — flujos críticos de usuario
//
// Por defecto apuntan al despliegue de producción; para correrlas
// contra un servidor local:  E2E_BASE_URL=http://localhost:3000 npm run test:e2e
// Requieren el navegador de Playwright una sola vez:
//   npx playwright install chromium
// ──────────────────────────────────────────────────

const baseURL = process.env.E2E_BASE_URL ?? "https://hypertrack-zeta.vercel.app";

// En entornos con proxy de salida (CI/VM), Chromium lo necesita explícito;
// en una máquina común la variable no existe y la conexión es directa.
function proxyFromEnv() {
  const raw = process.env.https_proxy ?? process.env.HTTPS_PROXY;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    return {
      server: `${url.protocol}//${url.host}`,
      ...(url.username
        ? {
            username: decodeURIComponent(url.username),
            password: decodeURIComponent(url.password),
          }
        : {}),
    };
  } catch {
    return undefined;
  }
}
const proxy = proxyFromEnv();

export default defineConfig({
  testDir: "./tests/e2e",
  // Producción en plan gratuito: arranques en frío lentos; margen amplio.
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    ...(proxy ? { proxy } : {}),
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
