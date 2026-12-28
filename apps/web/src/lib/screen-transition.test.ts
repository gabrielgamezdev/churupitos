import { describe, expect, it } from "vitest";

import { screenTransition, skipNextTransitionTo } from "./screen-transition";

const at = (pathname: string, index: number) => ({ pathname, index });

describe("cómo se pasa de una pantalla a otra", () => {
  it("entrar en algo va hacia delante, y el atrás, hacia atrás", () => {
    expect(screenTransition(at("/", 1), at("/currencies/ves", 2))).toBe("forward");
    expect(screenTransition(at("/currencies/ves", 2), at("/", 1))).toBe("back");
    expect(screenTransition(at("/envelopes", 2), at("/envelopes/abc", 3))).toBe("forward");
  });

  it("cambiar de sección se funde, también al volver a Inicio", () => {
    expect(screenTransition(at("/", 1), at("/budget", 2))).toBe("tab");
    expect(screenTransition(at("/budget", 2), at("/debts", 2))).toBe("tab");
    expect(screenTransition(at("/envelopes/abc", 3), at("/", 1))).toBe("tab");
  });

  it("un formulario sube al abrirse y baja al salir, se vaya como se vaya", () => {
    expect(screenTransition(at("/", 1), at("/operations/new", 2))).toBe("form-open");
    expect(screenTransition(at("/operations/new", 2), at("/", 1))).toBe("form-close");
    expect(screenTransition(at("/debts", 2), at("/debts/new", 3))).toBe("form-open");
  });

  it("al reemplazar sin moverse en el historial, lo dice la profundidad", () => {
    expect(screenTransition(at("/accounts/abc", 2), at("/currencies/ves", 2))).toBe("forward");
    expect(screenTransition(at("/settings/catalog", 3), at("/settings", 3))).toBe("back");
  });

  it("solo el mes o un filtro, o el paso de la barra por en medio, no se animan", () => {
    expect(screenTransition(at("/budget", 2), at("/budget", 2))).toBe(false);
    expect(screenTransition(undefined, at("/", 0))).toBe(false);
    skipNextTransitionTo("/envelopes");
    expect(screenTransition(at("/envelopes/abc", 3), at("/envelopes", 2))).toBe(false);
    expect(screenTransition(at("/envelopes", 2), at("/budget", 2))).toBe("tab");
  });

  it("si el paso de en medio no llega a verse, el salto se anima igual", () => {
    skipNextTransitionTo("/envelopes");
    expect(screenTransition(at("/envelopes/abc", 3), at("/budget", 2))).toBe("tab");
  });
});
