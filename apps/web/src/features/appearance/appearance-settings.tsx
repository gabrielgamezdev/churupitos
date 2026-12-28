import { Check, Plus } from "lucide-react";
import { useState } from "react";

import { List, ListRow } from "@/components/list";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { canVibrate, readHaptics, saveHaptics } from "@/lib/haptics";
import { cn } from "@/lib/utils";

import { PALETTES, THEMES, type PaletteId } from "./appearance";
import { useAppearance } from "./use-appearance";

// «Apariencia» en Ajustes (M17): el tema, claro, oscuro o el del teléfono, y la paleta, cada
// una con su vista previa en el tema que se está viendo; y la vibración al guardar, si el
// teléfono vibra. Cambia al momento y se guarda en este aparato.
export function AppearanceSettings() {
  const [appearance, change] = useAppearance();
  return (
    <section aria-labelledby="appearance-title" className="flex flex-col gap-3">
      <h2 id="appearance-title" className="text-heading">
        Apariencia
      </h2>
      <Segmented
        label="Tema"
        options={THEMES}
        value={appearance.theme}
        onChange={(theme) => change({ theme })}
      />
      <div role="radiogroup" aria-label="Paleta" className="grid grid-cols-2 gap-3">
        {PALETTES.map((palette) => {
          const checked = appearance.palette === palette.id;
          return (
            <button
              key={palette.id}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => change({ palette: palette.id })}
              className={cn(
                "flex flex-col gap-2 rounded-xl bg-surface-raised p-2 pb-3 text-left shadow-card transition-[transform,box-shadow] duration-(--dur-press) ease-out active:scale-[0.97] motion-reduce:active:scale-100",
                checked && "ring-2 ring-brand",
              )}
            >
              <PalettePreview palette={palette.id} />
              <span className="flex items-center gap-1 px-1 text-body font-medium">
                {palette.name}
                {checked && <Check aria-hidden="true" className="size-4 text-brand" />}
              </span>
              <span className="px-1 text-caption text-ink-muted">{palette.description}</span>
            </button>
          );
        })}
      </div>
      {canVibrate() && <HapticsRow />}
    </section>
  );
}

// Toda la fila enciende y apaga: el <label> lleva al interruptor.
function HapticsRow() {
  const [on, setOn] = useState(readHaptics);
  return (
    <List>
      <ListRow asChild>
        <label htmlFor="haptics" className="cursor-pointer">
          <span className="flex min-w-0 flex-col">
            <span className="text-body font-medium">Vibrar al guardar</span>
            <span className="text-caption text-ink-muted">
              Un toque corto cuando algo se guarda
            </span>
          </span>
          <Switch
            id="haptics"
            checked={on}
            onCheckedChange={(next) => {
              setOn(next);
              saveHaptics(next);
            }}
          />
        </label>
      </ListRow>
    </List>
  );
}

// Una paleta en pequeño: su fondo, una tarjeta con texto y el «+» de su color de acción.
// Lleva su \`data-palette\`, así que pinta con los colores de esa paleta y no los de la app.
export function PalettePreview({ palette, className }: { palette: PaletteId; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-palette={palette}
      className={cn(
        "flex h-20 items-end gap-2 rounded-[calc(var(--radius-xl)-0.5rem)] bg-surface p-2",
        className,
      )}
    >
      <span className="flex flex-1 flex-col gap-1.5 rounded-md bg-surface-raised p-2 shadow-card">
        <span className="h-2 w-3/4 rounded-full bg-ink" />
        <span className="h-1.5 w-1/2 rounded-full bg-brand" />
      </span>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
        <Plus className="size-4" />
      </span>
    </span>
  );
}
