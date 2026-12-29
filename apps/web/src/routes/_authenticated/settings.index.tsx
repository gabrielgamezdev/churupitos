import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { List, ListRow } from "@/components/list";
import { Screen } from "@/components/screen";
import { ScreenHeader } from "@/components/screen-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AppearanceSettings } from "@/features/appearance/appearance-settings";
import { ExportMonth } from "@/features/export/export-month";
import { useCurrentMember } from "@/features/household/use-current-member";
import { enterDemo } from "@/lib/demo";
import { supabase } from "@/lib/supabase";
import { useOnline } from "@/lib/use-online";

export const Route = createFileRoute("/_authenticated/settings/")({
  component: SettingsPage,
});

// Ajustes: lo que no es dinero, la apariencia (M17), los datos en CSV (M19), y los sobres y
// las cuentas (M11).
function SettingsPage() {
  const { session } = Route.useRouteContext();
  const member = useCurrentMember(session.user.id);
  const online = useOnline();

  return (
    <Screen>
      <ScreenHeader title="Ajustes" back={{ to: "/" }} backLabel="Volver a Inicio" />

      <section aria-labelledby="session-title" className="flex flex-col gap-3">
        <h2 id="session-title" className="text-heading">
          Sesión
        </h2>
        <List>
          <ListRow className="flex-col items-start justify-center gap-0.5">
            {member.isPending ? (
              <Skeleton aria-label="Cargando" className="h-4 w-32" />
            ) : (
              <span className="text-body">{member.data?.display_name ?? "Sin nombre"}</span>
            )}
            <span className="text-caption text-ink-muted">{session.user.email}</span>
          </ListRow>
        </List>
        {/* Al cerrar sesión, main.tsx vacía la caché y la ruta protegida manda al login. */}
        <Button variant="outline" disabled={!online} onClick={() => void supabase.auth.signOut()}>
          Cerrar sesión
        </Button>
        {!online && (
          <p className="text-caption text-ink-muted">
            Sin conexión no se podría volver a entrar: cierra la sesión cuando haya red.
          </p>
        )}
      </section>

      <AppearanceSettings />

      <ExportMonth />

      <section aria-labelledby="app-title" className="flex flex-col gap-3">
        <h2 id="app-title" className="text-heading">
          La app
        </h2>
        <List>
          <ListRow asChild>
            <Link to="/settings/catalog">
              <span className="text-body">Sobres y cuentas</span>
              <ChevronRight aria-hidden="true" className="size-5 text-ink-muted" />
            </Link>
          </ListRow>
          {/* La demo (M22): para enseñarle la app a alguien sin enseñarle estas cuentas. */}
          <ListRow asChild>
            <button type="button" onClick={() => enterDemo("/settings")} className="text-left">
              <span className="flex flex-col">
                <span className="text-body">Ver cómo funciona</span>
                <span className="text-caption text-ink-muted">
                  Un recorrido con datos inventados
                </span>
              </span>
              <ChevronRight aria-hidden="true" className="size-5 text-ink-muted" />
            </button>
          </ListRow>
          <ListRow asChild>
            <Link to="/gallery">
              <span className="text-body">Galería de componentes</span>
              <ChevronRight aria-hidden="true" className="size-5 text-ink-muted" />
            </Link>
          </ListRow>
          <ListRow>
            <span className="text-body">Versión</span>
            <span className="text-body text-ink-muted">{__APP_VERSION__}</span>
          </ListRow>
        </List>
      </section>
    </Screen>
  );
}
