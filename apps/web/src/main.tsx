import { QueryClientProvider } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { NotFound } from "./components/not-found";
import { IS_DEMO } from "./lib/demo";
import { CACHE_MAX_AGE_MS, queryClient, queryPersister } from "./lib/query-client";
import { screenTransition } from "./lib/screen-transition";
import { supabase } from "./lib/supabase";
import { routeTree } from "./routeTree.gen";
import "./styles.css";

// Cada cambio de pantalla, con su transición (M17): el tipo lo decide screenTransition y lo
// dibuja styles.css. Un navegador sin View Transitions cambia de pantalla sin más.
const router = createRouter({
  routeTree,
  context: { queryClient },
  // Una dirección que no lleva a ninguna pantalla (M17).
  defaultNotFoundComponent: NotFound,
  defaultViewTransition: {
    types: ({ fromLocation, toLocation }) => {
      const type = screenTransition(
        fromLocation && { pathname: fromLocation.pathname, index: fromLocation.state.__TSR_index },
        { pathname: toLocation.pathname, index: toLocation.state.__TSR_index },
      );
      return type ? [type] : false;
    },
  },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Al entrar o salir, las rutas vuelven a comprobar la sesión, y al salir no queda
// ningún dato de la cuenta anterior, ni en memoria ni guardado en el teléfono. Se
// aplaza con setTimeout porque Supabase bloquea su sesión mientras corre este
// callback: llamarlo desde dentro (como hace `beforeLoad` con `getSession`) puede
// quedarse esperando para siempre.
// En la demo no hay sesión de verdad que vigilar, ni caché guardada que tocar (ADR 0012).
supabase.auth.onAuthStateChange((event) => {
  if (IS_DEMO) return;
  if (event !== "SIGNED_IN" && event !== "SIGNED_OUT") return;
  setTimeout(() => {
    if (event === "SIGNED_OUT") {
      queryClient.clear();
      void queryPersister.removeClient();
    }
    void router.invalidate();
  }, 0);
});

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Falta el elemento #root en index.html");

// Cada versión de la app descarta lo guardado por la anterior (`buster`): la forma de
// los datos puede haber cambiado, y para actualizar ya hizo falta red.
// La demo no guarda nada en el teléfono: su caché es la foto, y la guardada es la de verdad.
async function start(root: HTMLElement) {
  if (IS_DEMO) {
    const { startDemo } = await import("./features/demo/start");
    await startDemo(queryClient);
  }
  createRoot(root).render(
    <StrictMode>
      {IS_DEMO ? (
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      ) : (
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister: queryPersister,
            maxAge: CACHE_MAX_AGE_MS,
            buster: __APP_VERSION__,
          }}
        >
          <RouterProvider router={router} />
        </PersistQueryClientProvider>
      )}
    </StrictMode>,
  );
}

void start(rootElement);
