// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

// El contraste de cada paleta (M17), leído del propio styles.css: lo que se publica es lo
// que se mide. WCAG 2.x: el texto, 4,5:1 sobre los fondos donde va; los bordes de control,
// 3:1 (docs/DESIGN_SYSTEM.md, «Accesibilidad»).
const css = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
const PALETTES = ["bosque", "lima", "cacao", "grafito"];
const TEXT = [
  "ink",
  "ink-muted",
  "brand",
  "money-in",
  "danger",
  "overdrawn",
  "third-party",
  "ves",
  "usd",
];
const SURFACES = ["surface", "surface-raised", "surface-sunken"];
// Texto sobre un relleno o sobre su fondo tintado.
const PAIRS = [
  ["on-brand", "brand"],
  ["on-accent", "accent"],
  ["brand", "brand-soft"],
  ["overdrawn", "overdrawn-soft"],
  ["third-party", "third-party-soft"],
  ["ves", "ves-soft"],
  ["usd", "usd-soft"],
];

type Theme = Record<string, string>;

// Los tokens `--nombre: light-dark(#claro, #oscuro);` del bloque de una paleta.
function tokensOf(palette: string): { light: Theme; dark: Theme } {
  const start = css.indexOf(`[data-palette="${palette}"]`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("\n}", start));
  const light: Theme = {};
  const dark: Theme = {};
  for (const match of body.matchAll(/--([\w-]+): light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\);/g)) {
    const [, name = "", lightHex = "", darkHex = ""] = match;
    light[name] = lightHex;
    dark[name] = darkHex;
  }
  return { light, dark };
}

function luminance(hex: string) {
  const channel = (index: number) => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

describe.each(PALETTES)("la paleta %s", (palette) => {
  const themes = tokensOf(palette);

  it.each(["light", "dark"] as const)("en %s, el texto se lee sobre todos sus fondos", (name) => {
    const theme = themes[name];
    const failures: string[] = [];
    for (const text of TEXT) {
      for (const surface of SURFACES) {
        const fg = theme[text];
        const bg = theme[surface];
        if (!fg || !bg) failures.push(`falta ${fg ? surface : text}`);
        else if (contrast(fg, bg) < 4.5) failures.push(`${text} sobre ${surface}`);
      }
    }
    for (const [fg = "", bg = ""] of PAIRS) {
      const a = theme[fg];
      const b = theme[bg];
      if (!a || !b) failures.push(`falta ${a ? bg : fg}`);
      else if (contrast(a, b) < 4.5) failures.push(`${fg} sobre ${bg}`);
    }
    expect(failures).toEqual([]);
  });

  it.each(["light", "dark"] as const)("en %s, los bordes de control se ven", (name) => {
    const theme = themes[name];
    for (const surface of ["surface", "surface-raised"]) {
      expect(contrast(theme["line-strong"] ?? "", theme[surface] ?? "")).toBeGreaterThanOrEqual(3);
    }
  });
});
