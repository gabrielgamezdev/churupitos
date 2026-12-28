import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { MailQuestionMark } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { useDocumentTitle } from "@/lib/document-title";

// Una dirección que no lleva a ninguna pantalla (M17): qué pasó, en una frase, y las dos
// salidas que sirven, Inicio y atrás. Sin barra de secciones: puede verse sin sesión.
export function NotFound() {
  useDocumentTitle("No existe");
  const router = useRouter();
  const canGoBack = useCanGoBack();
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm animate-rise flex-col items-center justify-center gap-6 px-4 py-8 text-center">
      <span className="grid size-24 place-items-center rounded-full bg-brand-soft text-brand">
        <MailQuestionMark aria-hidden="true" className="size-12" strokeWidth={1.5} />
      </span>
      <div className="flex flex-col gap-2">
        <p className="text-label text-ink-muted">Error 404</p>
        <h1 className="text-title">Esta pantalla no existe</h1>
        <p className="text-body text-ink-muted">
          La dirección no lleva a ninguna parte de Churupitos: puede que esté mal escrita o que sea
          de una versión anterior.
        </p>
      </div>
      <div className="flex w-full flex-col gap-2">
        <Link to="/" className={buttonVariants()}>
          Ir al inicio
        </Link>
        {canGoBack && (
          <Button variant="ghost" onClick={() => router.history.back()}>
            Volver atrás
          </Button>
        )}
      </div>
    </main>
  );
}
