import { describe, expect, it } from "vitest";

import { APPEARANCE_KEY, applyAppearance, readAppearance, saveAppearance } from "./appearance";

const storage = (value: string | null) => ({ getItem: () => value });

describe("la apariencia guardada", () => {
  it("sin nada guardado, o con algo que no se entiende, la de siempre", () => {
    expect(readAppearance(storage(null))).toEqual({ theme: "system", palette: "bosque" });
    expect(readAppearance(storage("no es json"))).toEqual({ theme: "system", palette: "bosque" });
    expect(readAppearance(storage('{"theme":"azul","palette":"neon"}'))).toEqual({
      theme: "system",
      palette: "bosque",
    });
  });

  it("lee lo elegido y lo guarda con su clave", () => {
    expect(readAppearance(storage('{"theme":"dark","palette":"cacao"}'))).toEqual({
      theme: "dark",
      palette: "cacao",
    });
    const saved: Record<string, string> = {};
    saveAppearance({ theme: "light", palette: "lima" }, { setItem: (k, v) => (saved[k] = v) });
    expect(JSON.parse(saved[APPEARANCE_KEY] ?? "")).toEqual({ theme: "light", palette: "lima" });
  });

  it("si el navegador no deja guardar, no se rompe", () => {
    expect(() =>
      saveAppearance(
        { theme: "light", palette: "lima" },
        {
          setItem: () => {
            throw new Error("lleno");
          },
        },
      ),
    ).not.toThrow();
  });

  it("en <html>, el tema solo si se fijó y la paleta solo si no es Bosque", () => {
    applyAppearance({ theme: "dark", palette: "grafito" });
    expect(document.documentElement.dataset).toMatchObject({ theme: "dark", palette: "grafito" });
    applyAppearance({ theme: "system", palette: "bosque" });
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    expect(document.documentElement.hasAttribute("data-palette")).toBe(false);
  });
});
