import type { Session } from "@supabase/supabase-js";

// La demo (M22, ADR 0012): la misma app, sin red, con una foto de datos inventados y un
// recorrido guiado encima. Se entra desde el login o desde Ajustes, y la pestaña se queda en
// la demo hasta salir de ella, aunque se recargue.
const DEMO_KEY = "churupitos.demo";

// Adónde se vuelve al salir: de donde se entró.
export type DemoExit = "/login" | "/settings";

function readExit(): DemoExit | null {
  try {
    const value = sessionStorage.getItem(DEMO_KEY);
    return value === "/login" || value === "/settings" ? value : null;
  } catch {
    return null;
  }
}

export const DEMO_EXIT = readExit();
export const IS_DEMO = DEMO_EXIT !== null;

// Quien «está dentro» en la foto: Ana, la de supabase/seed.sql.
export const DEMO_USER_ID = "00000000-0000-4000-8000-0000000000a1";

// Se recarga la página entera para que nada de la sesión de verdad (su caché, su cliente)
// quede en memoria junto a los datos inventados, ni al entrar ni al salir.
export function enterDemo(from: DemoExit) {
  sessionStorage.setItem(DEMO_KEY, from);
  window.location.assign("/");
}

export function exitDemo(clear: () => void) {
  sessionStorage.removeItem(DEMO_KEY);
  clear();
  window.location.assign(DEMO_EXIT ?? "/login");
}

// Una sesión de mentira: las pantallas solo leen el id de quien está dentro.
export function demoSession(): Session {
  return {
    access_token: "",
    refresh_token: "",
    expires_in: 0,
    token_type: "bearer",
    user: {
      id: DEMO_USER_ID,
      aud: "authenticated",
      app_metadata: {},
      user_metadata: {},
      created_at: "",
    },
  };
}
