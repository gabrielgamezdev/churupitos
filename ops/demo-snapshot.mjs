// Saca la foto de la demo (M22, ADR 0012): recorre en un Chrome sin ventana las pantallas
// del recorrido, con la cuenta de Ana y la base local llena con `npm run demo:load`, y guarda
// lo que quedó en la caché de la app en apps/web/src/features/demo/snapshot.json.
//
// La foto va a git, así que antes comprueba que la base local solo tiene la demo: con una
// copia de la nube restaurada, se niega.
//
// Uso: npm run db:start, npm run demo:load y npm run dev (en otra terminal); después,
//      npm run demo:snapshot. Chrome se busca en su sitio de siempre o en CHROME_PATH.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import puppeteer from "puppeteer-core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCAL_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const APP_URL = process.env.APP_URL ?? "http://localhost:5173";
const STEPS_FILE = join(root, "apps/web/src/features/demo/steps.ts");
const SNAPSHOT_FILE = join(root, "apps/web/src/features/demo/snapshot.json");
const CACHE_KEY = "churupitos-query-cache";
const CHROME_PATHS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

function fail(message) {
  console.error(message);
  process.exit(1);
}

// Solo lo de supabase/demo/demo-data.sql y supabase/seed.sql: ningún otro id.
async function checkDemoOnly() {
  const sql = postgres(LOCAL_URL, { max: 1, onnotice: () => {} });
  try {
    const [row] = await sql`
      select
        (select count(*) from public.accounts
          where id::text not like '00000000-0000-4000-a000-00000000d%')::int as accounts,
        (select count(*) from public.envelopes
          where id::text not like '00000000-0000-4000-b000-00000000d%')::int as envelopes,
        (select count(*) from public.household_members
          where user_id::text not in ('00000000-0000-4000-8000-0000000000a1',
                                      '00000000-0000-4000-8000-0000000000b2'))::int as members,
        (select count(*) from public.operations)::int as operations`;
    if (row.accounts || row.envelopes || row.members) {
      fail("La base local no tiene solo la demo: corre antes npm run db:reset y npm run demo:load.");
    }
    if (row.operations === 0) fail("La base local está vacía: corre antes npm run demo:load.");
  } catch (error) {
    fail(`No se pudo leer la base local (¿está levantada?): ${error.message}`);
  } finally {
    await sql.end();
  }
}

// Las pantallas del recorrido, sin repetir: cada `path` de steps.ts, entre comillas dobles.
function stepPaths() {
  const text = readFileSync(STEPS_FILE, "utf8");
  const source = text.replaceAll("${SAVINGS}", savingsId(text));
  return [...new Set([...source.matchAll(/path: [`"]([^`"]+)[`"]/g)].map((match) => match[1]))];
}

function savingsId(source) {
  return /const SAVINGS = "([^"]+)"/.exec(source)?.[1] ?? fail("steps.ts no tiene SAVINGS");
}

function localDate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

await checkDemoOnly();
const executablePath = CHROME_PATHS.find((path) => path && existsSync(path));
if (!executablePath) fail("No encuentro Chrome: dime dónde está con CHROME_PATH.");
try {
  await fetch(APP_URL);
} catch {
  fail(`La app no responde en ${APP_URL}: arranca antes npm run dev.`);
}

const browser = await puppeteer.launch({ executablePath, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(`${APP_URL}/login`, { waitUntil: "networkidle0" });
  await page.type("input[type=email]", "ana@ejemplo.test");
  await page.type("input[type=password]", "churupitos-dev-1");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.keyboard.press("Enter")]);
  if (new URL(page.url()).pathname === "/login") fail("No se pudo entrar con la cuenta de Ana.");

  for (const path of stepPaths()) {
    await page.goto(`${APP_URL}${path}`, { waitUntil: "networkidle0" });
    await new Promise((resolve) => setTimeout(resolve, 800));
    console.log(`  ${path}`);
  }
  // La caché se guarda en el teléfono con un segundo de retraso.
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const stored = await page.evaluate((key) => localStorage.getItem(key), CACHE_KEY);
  if (!stored) fail("La app no guardó nada en su caché.");

  const queries = JSON.parse(stored).clientState.queries.filter(
    (query) => query.state.status === "success",
  );
  // Una consulta por línea: así un cambio en la foto se lee en el diff.
  const body = queries.map((query) => JSON.stringify(query)).join(",\n");
  const today = localDate(new Date());
  writeFileSync(SNAPSHOT_FILE, `{"today":"${today}","queries":[\n${body}\n]}\n`);
  console.log(`Foto de la demo: ${queries.length} consultas, del ${today}.`);
} finally {
  await browser.close();
}
