import { XIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useEffect, useEffectEvent, useRef } from "react";

import { dragOffset, shouldDismiss } from "@/lib/sheet-drag";
import { cn } from "@/lib/utils";

// Una hoja que sube desde abajo, como el `Sheet` de shadcn con `side="bottom"` pero solo
// con ese lado: es el Dialog de Radix, que encierra el foco, bloquea el fondo y se
// cierra con un toque fuera. No vaul, que está abandonado (M7).

type CloseWatcherLike = { onclose: (() => void) | null; destroy: () => void };
type WithCloseWatcher = { CloseWatcher?: new () => CloseWatcherLike };

// El atrás de Android cierra la hoja en vez de salir de la pantalla. Radix no lo escucha:
// solo Escape. `CloseWatcher` (Chrome 126+) recibe ese atrás, y en un navegador sin él el
// atrás sale de la pantalla, como antes. Los tipos del DOM de TypeScript aún no lo traen.
function useCloseWatcher(open: boolean, onClose: () => void) {
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const Watcher = (window as WithCloseWatcher).CloseWatcher;
    if (!open || !Watcher) return;
    const watcher = new Watcher();
    watcher.onclose = () => close();
    return () => watcher.destroy();
  }, [open]);
}

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

function Sheet({ open, onOpenChange, children }: SheetProps) {
  useCloseWatcher(open, () => onOpenChange(false));
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {children}
    </DialogPrimitive.Root>
  );
}

interface SheetContentProps extends Omit<
  React.ComponentProps<typeof DialogPrimitive.Content>,
  "title"
> {
  // El título va siempre, aunque sea solo para el lector de pantalla.
  title: React.ReactNode;
  // Encima del título, pequeño: qué es («Gasto · Lunes 13»).
  eyebrow?: React.ReactNode;
}

// La hoja sigue al dedo desde su asa y su cabecera, no desde el contenido, que se desplaza;
// el velo se aclara a la par. Se mueve con estilos en línea, sin pasar por React: a 60
// cuadros por segundo no hay renders. Al cerrarse, la salida de Radix sigue desde donde
// la soltó el dedo.
// Desde `md`, la hoja es un panel a la derecha, a toda altura (M17).
const PANEL_QUERY = "(width >= 48rem)";

function useDragToDismiss() {
  const sheet = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ startY: number; startedAt: number; offset: number } | null>(null);

  const move = (offset: number) => {
    const height = sheet.current?.offsetHeight ?? 1;
    if (sheet.current) sheet.current.style.transform = offset ? `translateY(${offset}px)` : "";
    if (overlay.current) {
      overlay.current.style.opacity = offset > 0 ? String(1 - offset / height) : "";
    }
  };
  const settle = (animate: boolean) => {
    const transition = animate ? "var(--dur-sheet) var(--ease-drawer)" : "";
    if (sheet.current)
      sheet.current.style.transition = animate ? `transform ${transition}` : "none";
    if (overlay.current)
      overlay.current.style.transition = animate ? `opacity ${transition}` : "none";
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // La X se toca, no se arrastra; y el panel de la tablet o el PC no baja.
    if (event.button !== 0 || (event.target as Element).closest("button")) return;
    if (window.matchMedia(PANEL_QUERY).matches) return;
    drag.current = { startY: event.clientY, startedAt: event.timeStamp, offset: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
    settle(false);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current.offset = dragOffset(event.clientY - drag.current.startY);
    move(drag.current.offset);
  };
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    drag.current = null;
    if (!current) return;
    const height = sheet.current?.offsetHeight ?? 0;
    if (shouldDismiss(current.offset, event.timeStamp - current.startedAt, height)) {
      close.current?.click();
      return;
    }
    settle(true);
    move(0);
  };
  const onPointerCancel = () => {
    if (!drag.current) return;
    drag.current = null;
    settle(true);
    move(0);
  };

  return {
    sheetRef: sheet,
    overlayRef: overlay,
    closeRef: close,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel },
  };
}

function SheetContent({ title, eyebrow, className, children, ...props }: SheetContentProps) {
  const { sheetRef, overlayRef, closeRef, handlers } = useDragToDismiss();
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        ref={overlayRef}
        // Se aclara al ritmo de la hoja; con menos movimiento, igual: solo se desvanece.
        className="fixed inset-0 z-50 bg-scrim ease-drawer data-[state=closed]:animate-out data-[state=closed]:duration-(--dur-slow) data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-(--dur-sheet) data-[state=open]:fade-in-0"
      />
      <DialogPrimitive.Content
        ref={sheetRef}
        // Sin descripción aparte: lo que se lee es el contenido entero.
        aria-describedby={undefined}
        // Ningún campo se enfoca solo: abriría el teclado sin que se pidiera.
        onOpenAutoFocus={(event) => event.preventDefault()}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-lg bg-surface-raised pb-[env(safe-area-inset-bottom,0px)] outline-none",
          "md:inset-x-auto md:top-0 md:right-0 md:max-h-none md:w-[26rem] md:max-w-none md:rounded-none md:rounded-l-xl md:pt-[env(safe-area-inset-top,0px)] md:shadow-overlay",
          // Sube con la curva de cajón (M17) y baja más deprisa; con menos movimiento, solo se
          // desvanece.
          "slide-in-from-bottom slide-out-to-bottom ease-drawer data-[state=closed]:animate-out data-[state=closed]:duration-(--dur-slow) data-[state=open]:animate-in data-[state=open]:duration-(--dur-sheet)",
          "motion-reduce:fade-in-0 motion-reduce:fade-out-0 motion-reduce:slide-in-from-bottom-0 motion-reduce:slide-out-to-bottom-0",
          // El panel entra y sale por la derecha.
          "md:slide-in-from-bottom-0 md:slide-out-to-bottom-0 md:slide-in-from-right md:slide-out-to-right md:motion-reduce:slide-in-from-right-0 md:motion-reduce:slide-out-to-right-0",
          className,
        )}
        {...props}
      >
        {/* El asa y la cabecera se arrastran: sin gestos del navegador encima. */}
        <div {...handlers} className="shrink-0 touch-none">
          <div
            aria-hidden="true"
            className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line-strong/50 md:invisible"
          />
          <div className="flex items-start justify-between gap-2 px-4 pt-2">
            <div className="flex min-w-0 flex-col gap-0.5 pt-2">
              {eyebrow && <p className="text-label text-ink-muted">{eyebrow}</p>}
              <DialogPrimitive.Title className="text-title break-words">
                {title}
              </DialogPrimitive.Title>
            </div>
            <DialogPrimitive.Close
              ref={closeRef}
              aria-label="Cerrar"
              className="-mr-2 grid size-tap shrink-0 place-items-center rounded-md text-ink-muted hover:bg-surface-sunken"
            >
              <XIcon aria-hidden="true" className="size-5" />
            </DialogPrimitive.Close>
          </div>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-3 pb-4">
          {children}
        </div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export { Sheet, SheetContent };
