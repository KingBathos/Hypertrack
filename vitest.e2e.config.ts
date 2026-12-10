import { defineConfig } from "vitest/config";

// Suite E2E a nivel API (HTTP real contra el despliegue).
// Separada de vitest.config.ts para que `npm test` siga siendo
// hermético (sin red): se corre con `npm run test:e2e:api`.
export default defineConfig({
  test: {
    include: ["tests/e2e-api/**/*.test.ts"],
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
