import { describe, it, expect } from "vitest";
import { calculateTDEE, calculateMacroTargets } from "@/lib/domain/metabolic";

describe("Metabolic Domain Module (objetivos y valores por defecto)", () => {
  it("usa MODERATELY_ACTIVE (×1.55) como nivel de actividad por defecto", () => {
    expect(calculateTDEE(1800)).toBe(Math.round(1800 * 1.55 * 10) / 10);
  });

  it("en mantenimiento las calorías objetivo igualan el TDEE", () => {
    const macros = calculateMacroTargets(2500, 80, "MAINTENANCE");
    expect(macros.targetCalories).toBe(2500);
    expect(macros.proteinGrams).toBe(160); // 2.0 g/kg
  });

  it("en hipertrofia aplica un superávit del 10 % sobre el TDEE", () => {
    const macros = calculateMacroTargets(2500, 80, "HYPERTROPHY");
    expect(macros.targetCalories).toBe(2750);
  });

  it("la suma calórica de macros aproxima las calorías objetivo", () => {
    const macros = calculateMacroTargets(2600, 78, "MAINTENANCE");
    const totalKcal =
      macros.proteinGrams * 4 + macros.carbGrams * 4 + macros.fatGrams * 9;
    // Tolerancia por redondeos a gramos enteros.
    expect(Math.abs(totalKcal - macros.targetCalories)).toBeLessThanOrEqual(20);
  });
});
