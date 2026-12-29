import { useState } from "react";

import { Button } from "@/components/ui/button";

export type BarItem = {
  key: string;
  label: React.ReactNode;
  // La cifra, en texto: se lee sin mirar la barra.
  value: React.ReactNode;
  // De 0 a 1: el largo de la barra frente a la mayor.
  ratio: number;
};

// Una lista con barras (M20): cada fila, su nombre, su cifra y una barra fina de un solo
// color, como una tabla que además se ve de un vistazo. Muestra las primeras y, si hay más,
// «Ver todas».
export function BarList({ items, first = 6 }: { items: BarItem[]; first?: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, first);
  return (
    <div className="flex flex-col gap-1">
      <ul className="flex flex-col gap-3">
        {shown.map((item) => (
          <li key={item.key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-body">{item.label}</span>
              <span className="shrink-0 text-right text-amount">{item.value}</span>
            </div>
            <div aria-hidden="true" className="h-1.5 rounded-full bg-surface-sunken">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${Math.max(item.ratio, 0.02) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      {items.length > first && (
        <Button
          type="button"
          variant="link"
          className="self-start px-0"
          onClick={() => setAll(!all)}
        >
          {all ? "Ver menos" : `Ver todas (${items.length})`}
        </Button>
      )}
    </div>
  );
}
