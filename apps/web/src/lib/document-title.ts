import { useEffect } from "react";

// El título de cada pantalla en la pestaña del navegador y en las apps recientes del
// teléfono (M17): «Sobres · Churupitos». Al salir, vuelve a ser «Churupitos», el de
// index.html, que es el que llevan Inicio y el login.
export const APP_NAME = "Churupitos";

export function documentTitle(title?: string) {
  return title ? `${title} · ${APP_NAME}` : APP_NAME;
}

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = documentTitle(title);
    return () => {
      document.title = APP_NAME;
    };
  }, [title]);
}
