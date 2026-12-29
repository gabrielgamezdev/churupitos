import { IS_DEMO } from "@/lib/demo";

// El aviso de la demo (M22), arriba de cada pantalla: quien la ve sabe que los datos son
// inventados y que lo que cambie no dura.
export function DemoNotice() {
  if (!IS_DEMO) return null;
  return (
    <p className="rounded-lg bg-brand-soft px-3 py-2 text-caption text-brand">
      <span className="font-medium">Demo.</span> Los datos son inventados y se rehacen cada noche:
      toca lo que quieras.
    </p>
  );
}
