import { describe, it, expect } from "vitest";

// ──────────────────────────────────────────────────
// E2E a nivel API contra el sistema desplegado (HTTP real).
// Complementa la suite de interfaz (tests/e2e, Playwright) para
// entornos donde no puede correr un navegador: ejercita los mismos
// flujos críticos de punta a punta contra producción.
// Base URL configurable: E2E_BASE_URL (defecto: producción).
// ──────────────────────────────────────────────────

const BASE = process.env.E2E_BASE_URL ?? "https://hypertrack-zeta.vercel.app";

function uniqueUser() {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  return {
    email: `e2e-api-${suffix}@hypertrack.test`,
    password: "PruebaE2E123",
  };
}

function sessionCookie(response: Response): string | null {
  const setCookie = response.headers.get("set-cookie");
  if (!setCookie) return null;
  const match = setCookie.match(/ht_session=[^;]+/);
  return match ? match[0] : null;
}

describe("E2E API — flujos críticos en producción", () => {
  it("GET /api/health responde 200 con la base de datos operativa", async () => {
    const response = await fetch(`${BASE}/api/health`);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.status).toBe("ok");
    expect(body.checks.database.status).toBe("ok");
  });

  it("registro → login → dashboard con sesión válida", async () => {
    const user = uniqueUser();

    const register = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    expect(register.status).toBe(201);
    expect(sessionCookie(register)).toBeTruthy();

    const login = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    expect(login.status).toBe(200);
    const cookie = sessionCookie(login);
    expect(cookie).toBeTruthy();

    const dashboard = await fetch(`${BASE}/dashboard`, {
      headers: { Cookie: cookie as string },
      redirect: "follow",
    });
    expect(dashboard.status).toBe(200);
    expect(new URL(dashboard.url).pathname).toContain("/dashboard");
  });

  it("login con contraseña incorrecta es rechazado con 401", async () => {
    const user = uniqueUser();
    const register = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(user),
    });
    expect(register.status).toBe(201);

    const login = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, password: "ClaveEquivocada123" }),
    });
    expect(login.status).toBe(401);
    expect(sessionCookie(login)).toBeNull();
  });

  it("el dashboard sin sesión redirige al login", async () => {
    const response = await fetch(`${BASE}/dashboard`, { redirect: "follow" });
    expect(new URL(response.url).pathname).toContain("/login");
  });
});
