import { describe, expect, it } from "vitest";

import { currentDate, freezeClock, today } from "@/lib/months";

import snapshotText from "./snapshot.json?raw";
import { DEMO_STEPS } from "./steps";

describe("el recorrido de la demo", () => {
  it("cada paso va a una pantalla y resalta algo que se puede buscar", () => {
    for (const step of DEMO_STEPS) {
      expect(step.path.startsWith("/")).toBe(true);
      if (step.target) expect(() => document.querySelector(step.target!)).not.toThrow();
    }
  });

  it("empieza y termina sin resaltar nada, hablando de la app entera", () => {
    expect(DEMO_STEPS[0]?.target).toBeNull();
    expect(DEMO_STEPS.at(-1)?.target).toBeNull();
  });

  it("la foto tiene su día y las consultas de las pantallas", () => {
    const snapshot = JSON.parse(snapshotText) as { today: string; queries: unknown[] };
    expect(snapshot.today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(snapshot.queries.length).toBeGreaterThan(10);
  });
});

describe("el reloj de la demo", () => {
  it("se queda en el día de la foto, y suelto vuelve a la hora de verdad", () => {
    freezeClock(new Date("2026-06-15T12:00:00"));
    expect(today()).toBe("2026-06-15");
    expect(currentDate().getMonth()).toBe(5);
    freezeClock(null);
    expect(today()).toBe(today(new Date()));
  });
});
