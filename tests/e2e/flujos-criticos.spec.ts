import { test, expect } from "@playwright/test";

// ──────────────────────────────────────────────────
// E2E — flujos críticos contra el sistema desplegado
// Cada corrida crea usuarios de prueba únicos (sufijo temporal),
// por lo que la suite es repetible sin limpieza manual.
// ──────────────────────────────────────────────────

function uniqueUser() {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  return {
    email: `e2e-${suffix}@hypertrack.test`,
    password: "PruebaE2E123",
  };
}

test("el endpoint de salud responde OK con la base de datos operativa", async ({
  request,
}) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.status).toBe("ok");
  expect(body.checks.database.status).toBe("ok");
});

test("registro de un usuario nuevo desde la interfaz", async ({ page }) => {
  const user = uniqueUser();

  await page.goto("/register");
  await page.getByPlaceholder("tu@email.com").fill(user.email);
  await page.getByPlaceholder("Mínimo 8 caracteres").fill(user.password);
  await page.getByPlaceholder("Repite tu contraseña").fill(user.password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  // Al registrarse, el sistema lleva al onboarding de perfil.
  await page.waitForURL(/\/onboarding\/profile/);
});

test("login válido llega al dashboard", async ({ page, request }) => {
  const user = uniqueUser();

  // Alta por API para aislar el flujo de login en la interfaz.
  const register = await request.post("/api/auth/register", {
    data: { email: user.email, password: user.password },
  });
  expect(register.status()).toBe(201);

  await page.goto("/login");
  await page.getByPlaceholder("tu@email.com").fill(user.email);
  await page.getByPlaceholder("Tu contraseña").fill(user.password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  await page.waitForURL(/\/dashboard/);
});

test("login con contraseña incorrecta es rechazado", async ({ page, request }) => {
  const user = uniqueUser();

  const register = await request.post("/api/auth/register", {
    data: { email: user.email, password: user.password },
  });
  expect(register.status()).toBe(201);

  await page.goto("/login");
  await page.getByPlaceholder("tu@email.com").fill(user.email);
  await page.getByPlaceholder("Tu contraseña").fill("ClaveEquivocada123");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();

  await expect(
    page.getByText("Email o contraseña incorrectos. Verifica tus datos.")
  ).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});
