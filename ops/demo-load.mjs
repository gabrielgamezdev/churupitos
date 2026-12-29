// Llena una base con el año inventado de la demo (M22): supabase/demo/demo-data.sql.
// Antes la vacía, así que solo va contra la base local; la de la nube de verdad tiene la
// marca del corte y el script de la demo se niega a vaciarla (reset_imported_data).
//
// Uso: npm run demo:load

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCAL_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

const sql = postgres(LOCAL_URL, { max: 1, onnotice: () => {} });
try {
  await sql.unsafe(readFileSync(join(root, "supabase/demo/demo-data.sql"), "utf8"));
  const [counts] = await sql`
    select (select count(*) from public.operations)::int as operations,
           (select count(*) from public.services)::int as services,
           (select count(*) from public.debts)::int as debts`;
  console.log(
    `Demo cargada: ${counts.operations} movimientos, ${counts.services} servicios y ${counts.debts} deudas.`,
  );
} catch (error) {
  console.error(`No se pudo cargar la demo: ${error.message}`);
  process.exitCode = 1;
} finally {
  await sql.end();
}
