import { useQueryClient } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";

import { PullToRefresh } from "@/components/pull-to-refresh";
import { isFormScreen } from "@/components/sections";
import { DemoNotice } from "@/features/demo/demo-notice";
import { cn } from "@/lib/utils";

// El marco de cada pantalla: una columna para el pulgar, que respeta las barras del
// sistema y la barra de secciones, y se recarga entera al estirar hacia abajo. En una
// tablet o en el PC (M17) la columna se ensancha; un formulario, menos: un campo de lado a
// lado de la pantalla se lee mal.
export function Screen({ className, children }: { className?: string; children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <PullToRefresh onRefresh={() => queryClient.refetchQueries({ type: "active" })}>
      <main
        className={cn(
          "mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 md:px-8",
          isFormScreen(pathname) ? "md:max-w-lg" : "md:max-w-2xl",
          " pt-[max(0.5rem,env(safe-area-inset-top))] pb-[calc(var(--tab-bar-height)_+_env(safe-area-inset-bottom,0px)_+_1.5rem)]",
          className,
        )}
      >
        <DemoNotice />
        {children}
      </main>
    </PullToRefresh>
  );
}
