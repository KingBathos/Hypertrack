import { describe, it, expect } from "vitest";
import { generatePublicId } from "@/lib/utils/id";

describe("generatePublicId (prefijo + ULID)", () => {
  it("respeta el formato {prefijo}_{ULID de 26 caracteres}", () => {
    const id = generatePublicId("usr");
    expect(id).toMatch(/^usr_[0-9A-HJKMNP-TV-Z]{26}$/);
  });

  it("genera identificadores únicos en llamadas sucesivas", () => {
    const ids = new Set(Array.from({ length: 100 }, () => generatePublicId("usr")));
    expect(ids.size).toBe(100);
  });

  it("usa el prefijo recibido para cada tipo de entidad", () => {
    expect(generatePublicId("prf").startsWith("prf_")).toBe(true);
    expect(generatePublicId("wkt").startsWith("wkt_")).toBe(true);
  });
});
