import { Slot } from "radix-ui";

import { useReveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";

// Las listas del design system: un bloque `surface-raised` con filas separadas por
// una línea fina, apenas levantado del fondo (M17). Casi todo es una lista; solo las
// tarjetas de moneda no.
export function List({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      className={cn(
        "flex flex-col divide-y divide-hairline overflow-hidden rounded-xl bg-surface-raised shadow-card",
        className,
      )}
      {...props}
    />
  );
}

interface ListRowProps extends React.ComponentProps<"div"> {
  // Con `asChild`, la fila es su hijo (un enlace, un botón) y toda ella se toca.
  asChild?: boolean;
}

// Una fila: lo principal a la izquierda y la cifra a la derecha, de al menos `tap`
// de alto para el pulgar.
export function ListRow({ asChild = false, className, ...props }: ListRowProps) {
  const Comp = asChild ? Slot.Root : "div";
  // Si llega en lugar de un esqueleto, se aclara (M17).
  const reveal = useReveal();
  return (
    <li>
      <Comp
        className={cn(
          "flex min-h-tap items-center justify-between gap-3 px-4 py-3",
          // Al tocarla, el fondo; con ratón, un poco ya al pasar por encima.
          asChild &&
            "transition-colors duration-(--dur-fast) ease-out hover:bg-surface-sunken/60 active:bg-surface-sunken",
          reveal,
          className,
        )}
        {...props}
      />
    </li>
  );
}
