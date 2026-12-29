import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { exitDemo } from "@/lib/demo";

import { DEMO_STEPS } from "./steps";

type Rect = { top: number; left: number; width: number; height: number };

const STEP_KEY = "churupitos.demo.paso";
const PADDING = 6;
const BUBBLE_GAP = 12;
// Lo que ocupa la burbuja, más o menos: si no cabe ni encima ni debajo, va abajo del todo.
const BUBBLE_ROOM = 240;
// Tras llegar a una pantalla, lo que se deja para que se pinte y se asiente la transición.
const SETTLE_MS = 350;
// Lo que se espera a la pieza: si no sale, el paso se cuenta sin resaltar nada.
const WAIT_MS = 3000;

function readStep() {
  try {
    const saved = Number(sessionStorage.getItem(STEP_KEY));
    return Number.isInteger(saved) && saved > 0 && saved < DEMO_STEPS.length ? saved : 0;
  } catch {
    return 0;
  }
}

// La pieza a la vista: algunas existen dos veces, para el teléfono y para el PC.
const findTarget = (selector: string) =>
  [...document.querySelectorAll<HTMLElement>(selector)].find(
    (element) => element.getClientRects().length > 0,
  );

// El recorrido de la demo (M22), como un video pero en vivo: lleva la app de pantalla en
// pantalla, y en cada una un velo deja a la vista una pieza y dice qué es. Solo se puede ir
// adelante, atrás o salir: el velo tapa lo demás. El paso se guarda en la pestaña, así que
// recargar no lo reinicia.
export function DemoTour() {
  const router = useRouter();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(readStep);
  const [rect, setRect] = useState<Rect | null>(null);
  const [placed, setPlaced] = useState(false);
  const primary = useRef<HTMLButtonElement>(null);
  const step = DEMO_STEPS[index] ?? DEMO_STEPS[0]!;
  const here = location.pathname + location.searchStr;
  const arrived = here === step.path;
  const last = index === DEMO_STEPS.length - 1;

  const go = (next: number) => {
    setRect(null);
    setPlaced(false);
    setIndex(next);
    try {
      sessionStorage.setItem(STEP_KEY, String(next));
    } catch {
      // Sin almacenamiento, al recargar empieza de nuevo: no pasa nada.
    }
  };
  const leave = () => {
    sessionStorage.removeItem(STEP_KEY);
    exitDemo(() => queryClient.clear());
  };

  // A la pantalla del paso.
  useEffect(() => {
    if (!arrived) void router.navigate({ href: step.path });
  }, [arrived, step.path, router]);

  // Ya en ella, la pieza: se espera a que salga, se trae a la vista y se sigue su sitio, que
  // cambia al desplazarse o al girar el teléfono.
  useLayoutEffect(() => {
    if (!arrived) return;
    const started = Date.now();
    let timer = 0;
    let element: HTMLElement | undefined;
    const measure = () => {
      if (!element) return;
      const box = element.getBoundingClientRect();
      setRect({ top: box.top, left: box.left, width: box.width, height: box.height });
    };
    const find = () => {
      element = step.target ? findTarget(step.target) : undefined;
      if (step.target && !element && Date.now() - started < WAIT_MS) {
        timer = window.setTimeout(find, 150);
        return;
      }
      if (element) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        // Una pieza más alta que media pantalla se enseña desde arriba; las demás, al centro.
        const tall = element.getBoundingClientRect().height > window.innerHeight / 2;
        element.scrollIntoView({
          block: tall ? "start" : "center",
          behavior: reduced ? "auto" : "smooth",
        });
        measure();
        timer = window.setTimeout(measure, 450);
      } else {
        window.scrollTo({ top: 0 });
      }
      setPlaced(true);
    };
    timer = window.setTimeout(find, SETTLE_MS);
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [arrived, step.target]);

  useEffect(() => {
    if (placed) primary.current?.focus({ preventScroll: true });
  }, [placed, index]);

  // En el PC, las flechas pasan de un paso a otro y Escape sale, como en unas diapositivas.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") leave();
      else if (event.key === "ArrowRight" && placed && !last) go(index + 1);
      else if (event.key === "ArrowLeft" && placed && index > 0) go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const hole = placed && rect;
  // La burbuja, donde haya más sitio, debajo o encima de la pieza; si no cabe en ninguno (la
  // pieza es alta), abajo del todo. Sin pieza, en el centro.
  let bubbleStyle: React.CSSProperties = { top: "50%", transform: "translateY(-50%)" };
  if (hole) {
    const below = window.innerHeight - (rect.top + rect.height);
    const above = rect.top;
    if (Math.max(below, above) < BUBBLE_ROOM) {
      bubbleStyle = { bottom: "max(1rem, env(safe-area-inset-bottom))" };
    } else if (below >= above) {
      bubbleStyle = { top: rect.top + rect.height + PADDING + BUBBLE_GAP };
    } else {
      bubbleStyle = { bottom: window.innerHeight - rect.top + PADDING + BUBBLE_GAP };
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-step-title"
      className="fixed inset-0 z-[60]"
    >
      {/* El velo: una sombra enorme alrededor de la pieza, o la pantalla entera sin ella. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed rounded-xl transition-all duration-(--dur-slow) ease-in-out motion-reduce:transition-none"
        style={
          hole
            ? {
                top: rect.top - PADDING,
                left: rect.left - PADDING,
                width: rect.width + PADDING * 2,
                height: rect.height + PADDING * 2,
                boxShadow: "0 0 0 9999px var(--scrim)",
              }
            : { inset: 0, background: "var(--scrim)" }
        }
      />
      {placed && (
        <div
          className="fixed inset-x-4 mx-auto flex max-w-sm animate-rise flex-col gap-3 rounded-xl bg-surface-raised p-4 shadow-overlay"
          style={bubbleStyle}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-label text-ink-muted">
              Demo · {index + 1} de {DEMO_STEPS.length}
            </p>
            {!last && (
              <Button variant="ghost" onClick={leave} className="-my-2 -mr-2">
                Salir
              </Button>
            )}
          </div>
          <h2 id="demo-step-title" className="text-heading">
            {step.title}
          </h2>
          <p className="text-body">{step.text}</p>
          <div className="flex justify-end gap-2">
            {index > 0 && (
              <Button variant="outline" onClick={() => go(index - 1)}>
                Atrás
              </Button>
            )}
            <Button ref={primary} onClick={() => (last ? leave() : go(index + 1))}>
              {last ? "Salir de la demo" : "Siguiente"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
