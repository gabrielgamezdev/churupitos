import { useEffect, useState } from "react";

// El esqueleto que se funde (M17). Lo que se monta mientras todavía se ve algún esqueleto es
// lo que llega en su lugar: se aclara en vez de aparecer de golpe. Lo que ya estaba en la
// caché, que es casi siempre, aparece sin más: lo que se ve cien veces al día no se anima.
let skeletonsOnScreen = 0;

export function useCountAsSkeleton() {
  useEffect(() => {
    skeletonsOnScreen += 1;
    return () => {
      skeletonsOnScreen -= 1;
    };
  }, []);
}

export function useReveal() {
  const [reveal] = useState(() => skeletonsOnScreen > 0);
  return reveal ? "animate-reveal" : undefined;
}
