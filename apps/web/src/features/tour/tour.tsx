import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import { TOUR_SEEN_KEY, TOUR_STEPS, type TourStep } from "./steps";

type Rect = { top: number; left: number; width: number; height: number };

const PADDING = 6;
const BUBBLE_GAP = 12;
// Lo que ocupa la burbuja, más o menos: si no cabe ni encima ni debajo, va abajo del todo.
const BUBBLE_ROOM = 220;
// Lo que se espera a que Inicio cargue antes de empezar.
const WAIT_MS = 4000;
const SETTLE_MS = 600;

// La pieza a la vista: la barra de abajo y la lateral tienen las mismas, y solo una se ve.
const findTarget = (target: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`)].find(
    (element) => element.getClientRects().length > 0,
  );

// El recorrido guiado (M22): un velo que deja a la vista una pieza de la pantalla y, junto a
// ella, qué es. «Siguiente» pasa a la otra, «Saltar» lo cierra; Escape también. Al terminar
// o saltarlo, queda visto en este aparato.
export function Tour({ onClose }: { onClose: () => void }) {
  const [steps, setSteps] = useState<TourStep[] | null>(null);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const step = steps?.[index];

  // Empieza cuando Inicio enseña sus saldos (o se cansa de esperar), y deja fuera los pasos
  // cuya pieza no está.
  useEffect(() => {
    const started = Date.now();
    let timer = 0;
    const check = () => {
      if (findTarget("currencies") || Date.now() - started > WAIT_MS) {
        timer = window.setTimeout(
          () => setSteps(TOUR_STEPS.filter((candidate) => findTarget(candidate.target))),
          SETTLE_MS,
        );
      } else {
        timer = window.setTimeout(check, 200);
      }
    };
    check();
    return () => window.clearTimeout(timer);
  }, []);

  const close = () => {
    try {
      localStorage.setItem(TOUR_SEEN_KEY, "1");
    } catch {
      // Sin almacenamiento, se volverá a enseñar: no pasa nada.
    }
    onClose();
  };

  // La pieza, a la vista, y su sitio en la pantalla, que cambia al desplazarse o girar.
  useLayoutEffect(() => {
    if (!step) return;
    const element = findTarget(step.target);
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    const measure = () => {
      const box = element.getBoundingClientRect();
      setRect({ top: box.top, left: box.left, width: box.width, height: box.height });
    };
    measure();
    const timer = window.setTimeout(measure, 400);
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  useEffect(() => {
    if (steps?.length === 0) onClose();
  }, [steps, onClose]);

  useEffect(() => {
    next.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!steps || !step || !rect) return null;
  const last = index === steps.length - 1;
  // La burbuja, donde haya más sitio, debajo o encima de la pieza; si no cabe en ninguno
  // (la pieza es alta), abajo del todo, encima de ella.
  const room = { below: window.innerHeight - (rect.top + rect.height), above: rect.top };
  const place =
    Math.max(room.below, room.above) < BUBBLE_ROOM
      ? "bottom"
      : room.below >= room.above
        ? "below"
        : "above";
  const bubbleTop = place === "below" ? rect.top + rect.height + PADDING + BUBBLE_GAP : undefined;
  const bubbleBottom =
    place === "above"
      ? window.innerHeight - rect.top + PADDING + BUBBLE_GAP
      : place === "bottom"
        ? "max(1rem, env(safe-area-inset-bottom))"
        : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      className="fixed inset-0 z-[60]"
    >
      {/* El hueco: una sombra enorme alrededor de la pieza hace de velo. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed rounded-xl transition-all duration-(--dur-slow) ease-in-out motion-reduce:transition-none"
        style={{
          top: rect.top - PADDING,
          left: rect.left - PADDING,
          width: rect.width + PADDING * 2,
          height: rect.height + PADDING * 2,
          boxShadow: "0 0 0 9999px var(--scrim)",
        }}
      />
      <div
        className="fixed inset-x-4 mx-auto flex max-w-sm flex-col gap-3 rounded-xl bg-surface-raised p-4 shadow-overlay"
        style={{ top: bubbleTop, bottom: bubbleBottom }}
      >
        <p className="text-label text-ink-muted">
          {index + 1} de {steps.length}
        </p>
        <h2 id="tour-title" className="text-heading">
          {step.title}
        </h2>
        <p className="text-body">{step.text}</p>
        <div className="flex justify-end gap-2">
          {!last && (
            <Button variant="ghost" onClick={close}>
              Saltar
            </Button>
          )}
          <Button ref={next} onClick={() => (last ? close() : setIndex(index + 1))}>
            {last ? "Listo" : "Siguiente"}
          </Button>
        </div>
      </div>
    </div>
  );
}
