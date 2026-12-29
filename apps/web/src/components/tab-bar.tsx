import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  ChartColumn,
  ChartPie,
  HandCoins,
  House,
  Mail,
  Plus,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";

import {
  isFormScreen,
  registerContext,
  SECTIONS,
  SECTIONS_BEFORE_REGISTER,
  sectionOf,
  type Section,
  type SectionId,
} from "@/components/sections";
import { skipNextTransitionTo } from "@/lib/screen-transition";
import { cn } from "@/lib/utils";

const ICONS: Record<SectionId, LucideIcon> = {
  home: House,
  envelopes: Mail,
  budget: ChartPie,
  debts: HandCoins,
};

// La barra de secciones: Inicio · Sobres · ＋ · Presupuesto · Deudas (M7). El centro es
// para lo que más se hace, registrar, y no para una pantalla; así desaparecen los botones
// flotantes, que tapaban la columna de los importes.
//
// Deja el historial siempre como Inicio → la primera pantalla de una sección → lo que
// se abrió dentro. Así el atrás de Android vuelve a Inicio desde la primera pantalla
// de cualquier sección, y tocar la sección en la que se está vuelve a su principio.
// Para saber dónde está Inicio en el historial usa la posición que TanStack Router
// guarda en cada entrada (`__TSR_index`).
export function TabBar() {
  const router = useRouter();
  const location = useRouterState({ select: (state) => state.location });
  const index = location.state.__TSR_index;
  const current = sectionOf(location.pathname);
  // Dónde se vio Inicio por última vez.
  const homeIndex = useRef<number | null>(null);

  useEffect(() => {
    if (location.pathname === "/") homeIndex.current = index;
  }, [location.pathname, index]);

  const goTo = (section: Section) => {
    const home = homeIndex.current;
    const homeBelow = home !== null && home < index;

    if (section.id === "home") {
      if (location.pathname === "/") return;
      if (homeBelow) router.history.go(home - index);
      else void router.navigate({ to: "/", replace: true });
      return;
    }
    if (location.pathname === section.path) return;
    if (location.pathname === "/") {
      void router.navigate({ to: section.path });
      return;
    }
    if (homeBelow && home + 1 < index) {
      // Vuelve a la pantalla de justo encima de Inicio y la cambia por la sección. Ese paso
      // por en medio, la primera pantalla de la sección de antes, no se anima.
      const before = SECTIONS.find((candidate) => candidate.id === current);
      if (before) skipNextTransitionTo(before.path);
      const stop = router.history.subscribe(() => {
        stop();
        void router.navigate({ to: section.path, replace: true });
      });
      router.history.go(home + 1 - index);
      return;
    }
    if (homeBelow) {
      void router.navigate({ to: section.path, replace: true });
      return;
    }
    // Se entró directo por una dirección: Inicio debajo, y la sección encima.
    void router
      .navigate({ to: "/", replace: true })
      .then(() => router.navigate({ to: section.path }));
  };

  // En el teléfono, un formulario ocupa la pantalla entera; en la tablet o el PC, la barra
  // lateral se queda.
  const form = isFormScreen(location.pathname);

  const tab = (section: Section) => {
    const Icon = ICONS[section.id];
    const active = current === section.id;
    return (
      // Las cinco del mismo ancho, aunque «Presupuesto» no quepa en el suyo: así el ＋ queda
      // en el centro, y la etiqueta larga se sale un poco por los lados.
      <li key={section.id} className="flex min-w-0 flex-1 md:flex-none">
        <Link
          to={section.path}
          data-tour={section.id}
          aria-current={active ? "page" : undefined}
          onClick={(event) => {
            event.preventDefault();
            goTo(section);
          }}
          className={cn(
            "group/tab flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-label whitespace-nowrap transition-colors duration-(--dur-base) ease-out",
            // A la izquierda: icono y nombre en una fila, y la píldora es la fila entera.
            "md:h-11 md:flex-row md:justify-start md:gap-3 md:rounded-full md:px-3 md:text-body md:font-medium",
            active ? "text-brand md:bg-brand-soft" : "text-ink-muted md:hover:bg-surface-sunken",
          )}
        >
          {/* La sección activa, en una píldora detrás del icono, como en Android (M17).
              Al tocar, el icono se hunde. */}
          <span
            className={cn(
              "grid h-8 w-14 place-items-center rounded-full transition-[background-color,transform] duration-(--dur-base) ease-out group-active/tab:scale-90 motion-reduce:group-active/tab:scale-100 md:w-auto",
              active ? "bg-brand-soft" : "bg-transparent",
            )}
          >
            <Icon aria-hidden="true" className="size-6" />
          </span>
          {section.label}
        </Link>
      </li>
    );
  };

  return (
    <nav
      aria-label="Secciones"
      // En las transiciones entre pantallas, la barra se queda quieta encima (M17).
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 flex flex-col [view-transition-name:tab-bar] border-t border-hairline bg-surface-raised pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)]",
        "md:inset-x-auto md:top-0 md:left-0 md:w-(--sidebar-width) md:gap-6 md:border-t-0 md:border-r md:px-3 md:pt-[max(1.5rem,env(safe-area-inset-top))] md:pb-6",
        form && "max-md:hidden",
      )}
    >
      <p className="hidden items-center gap-2 px-3 text-heading md:flex">
        <img src="/favicon.svg" alt="" className="size-7" />
        Churupitos
      </p>
      <ul className="mx-auto flex h-(--tab-bar-height) w-full max-w-md md:mx-0 md:h-auto md:max-w-none md:flex-col md:gap-1">
        {SECTIONS.slice(0, SECTIONS_BEFORE_REGISTER).map(tab)}
        {/* A la izquierda, Registrar va primero y ancho: es lo que más se hace. */}
        <li className="flex min-w-0 flex-1 md:order-first md:mb-4 md:flex-none">
          {/* Registrar no es una sección: se abre encima de la pantalla en la que se está,
              con su cuenta o su sobre ya elegidos, y al guardar vuelve a ella. */}
          <Link
            to="/operations/new"
            data-tour="register"
            search={registerContext(location.pathname)}
            className="group/plus flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-label whitespace-nowrap text-brand md:h-12 md:flex-row md:gap-2 md:rounded-full md:bg-accent md:text-body md:font-semibold md:text-on-accent md:shadow-overlay md:transition-transform md:duration-(--dur-press) md:ease-out md:hover:bg-accent/90 md:active:scale-[0.97]"
          >
            <span className="grid size-12 place-items-center rounded-full bg-accent text-on-accent shadow-overlay transition-transform duration-(--dur-press) ease-out group-active/plus:scale-90 motion-reduce:group-active/plus:scale-100 md:size-auto md:bg-transparent md:shadow-none md:group-active/plus:scale-100">
              <Plus aria-hidden="true" className="size-6" />
            </span>
            Registrar
          </Link>
        </li>
        {SECTIONS.slice(SECTIONS_BEFORE_REGISTER).map(tab)}
      </ul>
      {/* Estadísticas y Ajustes, que en el teléfono se abren desde Inicio, aquí tienen sitio
          abajo (M20). */}
      <Link
        to="/stats"
        aria-current={location.pathname.startsWith("/stats") ? "page" : undefined}
        className="mt-auto hidden h-11 items-center gap-3 rounded-full px-3 text-body font-medium text-ink-muted transition-colors duration-(--dur-base) ease-out hover:bg-surface-sunken aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand md:flex"
      >
        <ChartColumn aria-hidden="true" className="size-6" />
        Estadísticas
      </Link>
      <Link
        to="/settings"
        aria-current={location.pathname.startsWith("/settings") ? "page" : undefined}
        className="hidden h-11 items-center gap-3 rounded-full px-3 text-body font-medium text-ink-muted transition-colors duration-(--dur-base) ease-out hover:bg-surface-sunken aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand md:flex"
      >
        <Settings aria-hidden="true" className="size-6" />
        Ajustes
      </Link>
    </nav>
  );
}
