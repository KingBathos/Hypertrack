import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Mismo alias que tsconfig: "@/*" -> "./src/*"
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    // La suite principal es hermética (sin red ni navegador): las
    // pruebas E2E viven en tests/ y tienen sus propios comandos
    // (test:e2e con Playwright, test:e2e:api contra el despliegue).
    exclude: ["**/node_modules/**", "tests/**"],
    // Los tests de integración levantan un MongoDB en memoria; el primer
    // arranque puede tardar (descarga del binario incluida).
    testTimeout: 60_000,
    hookTimeout: 300_000,
  },
});
