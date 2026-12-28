// La apariencia que se elige en Ajustes (M17): el tema y la paleta. Se guarda en cada
// aparato, no en la base: es de quien mira, no del hogar. index.html la aplica antes de
// pintar, con la misma clave, para que no se vea un destello del tema de antes.

export type ThemeChoice = "system" | "light" | "dark";
export type PaletteId = "bosque" | "lima" | "cacao" | "grafito";
export type Appearance = { theme: ThemeChoice; palette: PaletteId };

export const APPEARANCE_KEY = "churupitos.apariencia";
export const DEFAULT_APPEARANCE: Appearance = { theme: "system", palette: "bosque" };

export const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "Del teléfono" },
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
];

export const PALETTES: { id: PaletteId; name: string; description: string }[] = [
  { id: "bosque", name: "Bosque", description: "El verde de siempre, sobre un blanco verdoso" },
  { id: "lima", name: "Lima", description: "Un verde lima atrevido para lo que se pulsa" },
  { id: "cacao", name: "Cacao", description: "Crema y chocolate, con el verde de la marca" },
  { id: "grafito", name: "Grafito", description: "Grises neutros y botones en negro" },
];

const isTheme = (value: unknown): value is ThemeChoice =>
  THEMES.some((theme) => theme.value === value);
const isPalette = (value: unknown): value is PaletteId =>
  PALETTES.some((palette) => palette.id === value);

// Lo guardado; si no hay nada, o el navegador no deja leerlo, lo de siempre.
export function readAppearance(storage: Pick<Storage, "getItem"> = localStorage): Appearance {
  try {
    const saved = JSON.parse(storage.getItem(APPEARANCE_KEY) ?? "{}") as Partial<Appearance>;
    return {
      theme: isTheme(saved.theme) ? saved.theme : DEFAULT_APPEARANCE.theme,
      palette: isPalette(saved.palette) ? saved.palette : DEFAULT_APPEARANCE.palette,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function saveAppearance(
  appearance: Appearance,
  storage: Pick<Storage, "setItem"> = localStorage,
) {
  try {
    storage.setItem(APPEARANCE_KEY, JSON.stringify(appearance));
  } catch {
    // Sin almacenamiento (una ventana privada), vale mientras dure la visita.
  }
}

// En <html>: `data-theme` solo si se fijó a mano, y `data-palette` solo si no es Bosque.
export function applyAppearance(appearance: Appearance, doc: Document = document) {
  const root = doc.documentElement;
  if (appearance.theme === "system") root.removeAttribute("data-theme");
  else root.dataset.theme = appearance.theme;
  if (appearance.palette === DEFAULT_APPEARANCE.palette) root.removeAttribute("data-palette");
  else root.dataset.palette = appearance.palette;
  syncThemeColor(doc);
}

// La barra del sistema, del color del fondo que se ve ahora: con el tema fijado a mano, la
// de index.html (una por esquema del teléfono) diría otro.
export function syncThemeColor(doc: Document = document) {
  const color = doc.defaultView?.getComputedStyle(doc.body).backgroundColor;
  if (!color) return;
  for (const meta of doc.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = color;
  }
}
