import { hydrate, type DehydratedState, type QueryClient } from "@tanstack/react-query";

import { freezeClock } from "@/lib/months";

// La foto de la demo: lo que tenían en caché las pantallas del recorrido, con datos
// inventados, y el día en que se tomó. La saca `npm run demo:snapshot` (README).
type DemoSnapshot = { today: string; queries: DehydratedState["queries"] };

// Antes de pintar nada: el reloj, en el día de la foto, y la caché, llena con ella. Lo que
// está en la foto no se vuelve a pedir nunca; lo que no, fallaría sin red al momento.
export async function startDemo(queryClient: QueryClient) {
  const { default: raw } = await import("./snapshot.json?raw");
  const snapshot = JSON.parse(raw) as DemoSnapshot;
  freezeClock(new Date(`${snapshot.today}T12:00:00`));
  queryClient.setDefaultOptions({
    queries: {
      staleTime: Infinity,
      gcTime: Infinity,
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  });
  const now = Date.now();
  hydrate(queryClient, {
    mutations: [],
    queries: snapshot.queries.map((query) => ({
      ...query,
      state: { ...query.state, dataUpdatedAt: now },
    })),
  });
}
