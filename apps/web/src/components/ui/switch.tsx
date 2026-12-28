import { cn } from "@/lib/utils";

interface SwitchProps extends Omit<React.ComponentProps<"button">, "onChange"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

// Un sí o no que se aplica al momento (M17). La bola se estira mientras se pulsa, hacia
// donde va a ir, y al soltar corre a su lado: el interruptor «elástico». El nombre lo da su
// <label> (htmlFor) o `aria-label`.
export function Switch({ checked, onCheckedChange, className, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "group/switch relative h-7 w-12 shrink-0 rounded-full bg-line-strong transition-colors duration-(--dur-base) ease-out aria-checked:bg-brand",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-surface-raised shadow-card",
          "transition-[transform,width] duration-(--dur-base) ease-out motion-reduce:transition-none",
          // Pulsado, se estira; encendido, a la derecha, y estirado sin salirse.
          "group-active/switch:w-7.5 group-aria-checked/switch:translate-x-5 group-aria-checked/switch:group-active/switch:translate-x-3.5",
        )}
      />
    </button>
  );
}
