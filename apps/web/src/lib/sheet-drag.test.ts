import { describe, expect, it } from "vitest";

import { dragOffset, shouldDismiss } from "./sheet-drag";

describe("arrastrar una hoja", () => {
  it("hacia abajo sigue al dedo; hacia arriba se resiste cada vez más", () => {
    expect(dragOffset(80)).toBe(80);
    expect(dragOffset(-20)).toBeLessThan(0);
    expect(dragOffset(-20)).toBeGreaterThan(-20);
    expect(dragOffset(-200) - dragOffset(-100)).toBeGreaterThan(-20);
  });

  it("se cierra al bajar una cuarta parte o con un lanzamiento, y si no, vuelve", () => {
    expect(shouldDismiss(150, 600, 500)).toBe(true);
    expect(shouldDismiss(60, 100, 500)).toBe(true);
    expect(shouldDismiss(60, 600, 500)).toBe(false);
    expect(shouldDismiss(-30, 50, 500)).toBe(false);
    expect(shouldDismiss(5, 1, 500)).toBe(false);
  });
});
