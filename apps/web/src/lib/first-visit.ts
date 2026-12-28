import { useEffect, useState } from "react";

// Si es la primera vez que se ve una pantalla desde que se abrió la app: lo que solo se
// anima entonces (el escalonado de Inicio, M17) no se repite al ir y volver.
const seen = new Set<string>();

export function useFirstVisit(key: string) {
  const [first] = useState(() => !seen.has(key));
  useEffect(() => {
    seen.add(key);
  }, [key]);
  return first;
}
