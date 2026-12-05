/**
 * Test de integración de la ruta POST /api/auth/login.
 *
 * Ejercita el endpoint de punta a punta contra un MongoDB real en
 * memoria (mongodb-memory-server): validación, credenciales correctas,
 * conteo de intentos fallidos y el bloqueo por fuerza bruta al quinto
 * fallo (cuenta LOCKED + lockedUntil), incluida su expiración.
 *
 * Las variables de entorno se fijan ANTES de importar la ruta porque
 * src/lib/db/mongodb.ts lee MONGODB_URI/MONGODB_DB al cargar el módulo.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import type { Db } from "mongodb";

const TEST_EMAIL = "integracion@hypertrack.test";
const TEST_PASSWORD = "ClaveSegura123";
const PUBLIC_ID = "usr_integracion_login";

let mongod: MongoMemoryServer;
let POST: (request: Request) => Promise<Response>;
let db: Db;

function loginRequest(email: string, password: string): Request {
  return new Request("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

async function getTestUser() {
  return db.collection("users").findOne({ publicId: PUBLIC_ID });
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_DB = "hypertrack_login_integration";
  process.env.AUTH_SECRET = "secreto-solo-para-tests-de-integracion";

  // Importes dinámicos: deben ocurrir DESPUÉS de fijar el entorno.
  const route = await import("@/app/api/auth/login/route");
  POST = route.POST as typeof POST;
  const { getDb } = await import("@/lib/db/mongodb");
  db = await getDb();

  // Semilla: un usuario activo con hash argon2id, como lo crea el registro.
  const argon2 = (await import("argon2")).default;
  const passwordHash = await argon2.hash(TEST_PASSWORD);
  await db.collection("users").insertOne({
    publicId: PUBLIC_ID,
    role: "USER",
    email: {
      value: TEST_EMAIL,
      normalized: TEST_EMAIL,
      verified: true,
      verifiedAt: new Date(),
    },
    authentication: {
      passwordHash,
      failedAttempts: 0,
      lockedUntil: null,
    },
    account: { status: "ACTIVE" },
    audit: { createdAt: new Date(), updatedAt: new Date() },
  });
});

afterAll(async () => {
  await mongod?.stop();
});

describe("POST /api/auth/login (integración)", () => {
  it("acepta credenciales correctas y emite la cookie de sesión", async () => {
    const res = await POST(loginRequest(TEST_EMAIL, TEST_PASSWORD));
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.publicId).toBe(PUBLIC_ID);
    expect(res.headers.get("set-cookie")).toContain("ht_session=");
  });

  it("rechaza un body inválido con 422", async () => {
    const res = await POST(loginRequest("no-es-un-email", ""));
    expect(res.status).toBe(422);
  });

  it("cuenta los intentos fallidos sin bloquear antes del quinto", async () => {
    for (let i = 1; i <= 4; i++) {
      const res = await POST(loginRequest(TEST_EMAIL, "clave-incorrecta"));
      expect(res.status).toBe(401);

      const user = await getTestUser();
      expect(user?.authentication.failedAttempts).toBe(i);
      expect(user?.account.status).toBe("ACTIVE");
    }
  });

  it("bloquea la cuenta al quinto intento fallido (fuerza bruta)", async () => {
    const res = await POST(loginRequest(TEST_EMAIL, "clave-incorrecta"));
    expect(res.status).toBe(401);

    const user = await getTestUser();
    expect(user?.authentication.failedAttempts).toBe(5);
    expect(user?.account.status).toBe("LOCKED");
    expect(user?.authentication.lockedUntil).toBeInstanceOf(Date);
    expect(
      new Date(user!.authentication.lockedUntil).getTime()
    ).toBeGreaterThan(Date.now());
  });

  it("rechaza incluso la contraseña correcta mientras dura el bloqueo", async () => {
    const res = await POST(loginRequest(TEST_EMAIL, TEST_PASSWORD));
    expect(res.status).toBe(403);

    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("ACCOUNT_LOCKED");
  });

  it("vuelve a aceptar el login cuando el bloqueo expira y resetea el contador", async () => {
    // Simula el paso de los 15 minutos del bloqueo.
    await db
      .collection("users")
      .updateOne(
        { publicId: PUBLIC_ID },
        { $set: { "authentication.lockedUntil": new Date(Date.now() - 1000) } }
      );

    const res = await POST(loginRequest(TEST_EMAIL, TEST_PASSWORD));
    expect(res.status).toBe(200);

    const user = await getTestUser();
    expect(user?.authentication.failedAttempts).toBe(0);
    expect(user?.authentication.lockedUntil).toBeNull();
    expect(user?.account.status).toBe("ACTIVE");
  });
});
