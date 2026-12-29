// El modo demo (M22): la misma app, construida contra la base de la demo, con datos
// inventados. Lo deciden las variables de entorno de cada publicación; en la de verdad no
// hay ninguna de estas, salvo, si se quiere, la dirección de la demo para enlazarla.

export const IS_DEMO = import.meta.env.VITE_DEMO_MODE === "true";

// La cuenta pública de la demo: no es un secreto, es para que cualquiera entre sin
// escribir nada. La base de la demo solo tiene datos inventados y se rehace cada noche.
export const DEMO_EMAIL = import.meta.env.VITE_DEMO_EMAIL ?? "";
export const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD ?? "";

// En la app de verdad, dónde está la demo, para enlazarla desde el login.
export const DEMO_URL = import.meta.env.VITE_DEMO_URL ?? "";
