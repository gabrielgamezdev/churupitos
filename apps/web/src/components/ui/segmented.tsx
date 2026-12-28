import { cn } from "@/lib/utils";

interface SegmentedProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

// Elegir una de pocas opciones a la vista, como Gasto o Ingreso: un grupo de radios con
// la elegida en relieve. El relieve es una pieza aparte que se desliza a la elegida (M17):
// se ve de dónde viene y adónde va.
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  const index = options.findIndex((option) => option.value === value);
  const count = options.length;
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="relative grid auto-cols-fr grid-flow-col gap-1 rounded-md bg-surface-sunken p-1"
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-1 left-1 rounded-[calc(var(--radius-md)-0.25rem)] bg-surface-raised shadow-card transition-transform duration-(--dur-base) ease-out motion-reduce:transition-none",
          index < 0 && "hidden",
        )}
        // Un hueco de ancho, y se mueve su propio ancho más el espacio entre opciones.
        style={{
          width: `calc((100% - 0.5rem - ${count - 1} * 0.25rem) / ${count})`,
          transform: `translateX(calc(${Math.max(index, 0)} * (100% + 0.25rem)))`,
        }}
      />
      {options.map((option) => {
        const checked = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => onChange(option.value)}
            className={cn(
              // Radio concéntrico: el del grupo menos su relleno.
              "relative min-h-10 rounded-[calc(var(--radius-md)-0.25rem)] px-2 text-body transition-colors duration-(--dur-base) ease-out",
              checked ? "font-medium text-ink" : "text-ink-muted",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
