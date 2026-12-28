import { afterEach, describe, expect, it, vi } from "vitest";

import { buzz, readHaptics, saveHaptics } from "./haptics";

describe("la vibración al guardar", () => {
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("viene encendida, y se apaga y se enciende", () => {
    expect(readHaptics()).toBe(true);
    saveHaptics(false);
    expect(readHaptics()).toBe(false);
    saveHaptics(true);
    expect(readHaptics()).toBe(true);
  });

  it("vibra solo si está encendida", () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal("navigator", { ...navigator, vibrate });
    buzz();
    expect(vibrate).toHaveBeenCalledOnce();
    saveHaptics(false);
    buzz();
    expect(vibrate).toHaveBeenCalledOnce();
  });
});
