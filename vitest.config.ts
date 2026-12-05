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
    // Los tests de integración levantan un MongoDB en memoria; el primer
    // arranque puede tardar (descarga del binario incluida).
    testTimeout: 60_000,
    hookTimeout: 300_000,
  },
});
