import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { LoginValues } from "@/features/auth/login-schema";
import { authErrorMessage } from "@/features/auth/auth-error-message";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";

// El login de la demo (M22): un botón, sin escribir nada, con la cuenta pública de la demo.
export function DemoSignIn({ onSubmit }: { onSubmit: (values: LoginValues) => Promise<void> }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enter = async () => {
    setPending(true);
    setError(null);
    try {
      await onSubmit({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
    } catch (cause) {
      setError(authErrorMessage(cause));
      setPending(false);
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <Button pending={pending} disabled={pending} onClick={() => void enter()}>
        {pending ? "Entrando…" : "Entrar a la demo"}
      </Button>
      <p className="text-center text-caption text-ink-muted">
        Con datos inventados: nada de lo que veas es de nadie.
      </p>
      {error && (
        <p role="alert" className="text-center text-body text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
