import { Link, useCanGoBack, useRouter, type LinkProps } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { useDocumentTitle } from "@/lib/document-title";

interface ScreenHeaderProps {
  title: string;
  // Adónde lleva la flecha cuando no hay pantalla anterior (se entró por un enlace).
  // Sin él no hay flecha: es la primera pantalla de una sección.
  back?: LinkProps;
  backLabel?: string;
  // A la derecha del título: la acción de la pantalla, como «Agregar» en Deudas o
  // Ajustes en Inicio.
  action?: React.ReactNode;
  // Debajo del título: el saldo de lo que se mira.
  children?: React.ReactNode;
}

// Atrás, el título y el saldo de lo que se mira. Si se llegó desde otra pantalla de la
// app, la flecha vuelve a ella, igual que el atrás de Android; si no, va a `back` sin
// dejar rastro en el historial.
export function ScreenHeader({ title, back, backLabel, action, children }: ScreenHeaderProps) {
  // El título de la pantalla es también el de la pestaña y el de las apps recientes (M17).
  useDocumentTitle(title);
  const router = useRouter();
  const canGoBack = useCanGoBack();

  return (
    <header className="flex flex-col gap-1">
      {back ? (
        <div className="-ml-3 flex items-center gap-1">
          <Link
            {...back}
            replace
            aria-label={backLabel}
            className={buttonVariants({ variant: "ghost", size: "icon" })}
            onClick={(event) => {
              if (!canGoBack) return;
              event.preventDefault();
              router.history.back();
            }}
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-title">{title}</h1>
          {action}
        </div>
      ) : (
        <div className="flex min-h-tap items-center justify-between gap-2">
          <h1 className="min-w-0 truncate text-title">{title}</h1>
          {action}
        </div>
      )}
      {children}
    </header>
  );
}
