import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { documentTitle, useDocumentTitle } from "./document-title";

describe("el título de cada pantalla", () => {
  it("lleva la pantalla y el nombre de la app; sin pantalla, solo el nombre", () => {
    expect(documentTitle("Sobres")).toBe("Sobres · Churupitos");
    expect(documentTitle()).toBe("Churupitos");
  });

  it("se pone al entrar y vuelve al de la app al salir", () => {
    const { unmount } = renderHook(() => useDocumentTitle("Deudas"));
    expect(document.title).toBe("Deudas · Churupitos");
    unmount();
    expect(document.title).toBe("Churupitos");
  });
});
