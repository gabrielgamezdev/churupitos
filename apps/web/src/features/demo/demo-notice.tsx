import { IS_DEMO } from "@/lib/demo";

// El aviso de la demo (M22), arriba de cada pantalla: lo que se ve no es de nadie.
export function DemoNotice() {
  if (!IS_DEMO) return null;
  return (
    <p className="rounded-lg bg-brand-soft px-3 py-2 text-caption text-brand">
      <span className="font-medium">Demo.</span> Los datos son inventados.
    </p>
  );
}
