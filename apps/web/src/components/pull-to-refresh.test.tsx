import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PULL_MAX_PX, pullDistance } from "@/lib/pull-distance";

import { PULL_THRESHOLD_PX, PullToRefresh } from "./pull-to-refresh";

// Con la resistencia, el indicador baja menos que el dedo.
function pull(fingerPx: number) {
  fireEvent.touchStart(window, { touches: [{ clientY: 100 }] });
  fireEvent.touchMove(window, { touches: [{ clientY: 100 + fingerPx }] });
  fireEvent.touchEnd(window, { touches: [] });
}

describe("la resistencia al estirar", () => {
  it("al principio sigue al dedo, cada vez cuesta más y nunca pasa del tope", () => {
    expect(pullDistance(-20)).toBe(0);
    expect(pullDistance(0)).toBe(0);
    expect(pullDistance(10)).toBeGreaterThan(7);
    const steps = [40, 80, 120, 160, 200].map(pullDistance);
    const gains = steps.slice(1).map((value, i) => value - (steps[i] ?? 0));
    expect(gains.every((gain, i) => i === 0 || gain < (gains[i - 1] ?? 0))).toBe(true);
    expect(pullDistance(10_000)).toBeLessThanOrEqual(PULL_MAX_PX);
  });

  it("el umbral llega con un tirón decidido, no con uno corto", () => {
    expect(pullDistance(PULL_THRESHOLD_PX * 2 + 10)).toBeGreaterThanOrEqual(PULL_THRESHOLD_PX);
    expect(pullDistance(PULL_THRESHOLD_PX * 1.5)).toBeLessThan(PULL_THRESHOLD_PX);
  });
});

describe("PullToRefresh", () => {
  it("recarga al estirar lo suficiente desde arriba", async () => {
    const onRefresh = vi.fn(() => Promise.resolve());
    render(<PullToRefresh onRefresh={onRefresh}>contenido</PullToRefresh>);
    await act(async () => pull(PULL_THRESHOLD_PX * 2 + 10));
    expect(onRefresh).toHaveBeenCalledOnce();
  });

  it("un tirón corto no recarga", async () => {
    const onRefresh = vi.fn(() => Promise.resolve());
    render(<PullToRefresh onRefresh={onRefresh}>contenido</PullToRefresh>);
    await act(async () => pull(PULL_THRESHOLD_PX));
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("con la pantalla desplazada, estirar no recarga", async () => {
    const onRefresh = vi.fn(() => Promise.resolve());
    render(<PullToRefresh onRefresh={onRefresh}>contenido</PullToRefresh>);
    window.scrollY = 300;
    await act(async () => pull(PULL_THRESHOLD_PX * 3));
    window.scrollY = 0;
    expect(onRefresh).not.toHaveBeenCalled();
  });
});
