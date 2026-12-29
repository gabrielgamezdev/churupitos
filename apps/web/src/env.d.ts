interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
  // El modo demo (M22): solo en la publicación de la demo.
  readonly VITE_DEMO_MODE?: string;
  readonly VITE_DEMO_EMAIL?: string;
  readonly VITE_DEMO_PASSWORD?: string;
  // En la de verdad, si se quiere enlazar la demo desde el login.
  readonly VITE_DEMO_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// La pone vite.config.ts al construir: el commit publicado, o «local».
declare const __APP_VERSION__: string;
// También: la carpeta del lector de capturas, con su versión en la ruta (M15).
declare const __OCR_PATH__: string;
