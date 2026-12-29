// Llena una base con el año inventado de la demo (M22): supabase/demo/demo-data.sql.
// Antes la vacía. La base de verdad tiene la marca del corte, y con ella el script de la
// demo se niega a vaciarla (reset_imported_data); además, aquí no se acepta su proyecto.
//
// Uso: npm run demo:load               la base local
//      npm run demo:load -- --demo     la base de la demo (ADR 0011): la de DEMO_DATABASE_URL,
//                                      del entorno (la CI) o de privado/.env. Además, el primer
//                                      usuario de su Auth pasa a ser del hogar y, con
//                                      DEMO_PASSWORD, recupera la contraseña pública.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCAL_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const demo = process.argv.includes("--demo");

function demoUrl() {
  const envFile = join(root, "privado/.env");
  if (!process.env.DEMO_DATABASE_URL && existsSync(envFile)) process.loadEnvFile(envFile);
  const url = process.env.DEMO_DATABASE_URL;
  if (!url) {
    console.error("Falta DEMO_DATABASE_URL: la conexión a la base de la demo (README, «La demo»).");
    process.exit(1);
  }
  // Si esta carpeta está enlazada a la base de verdad, la de la demo tiene que ser otra.
  const refFile = join(root, "supabase/.temp/project-ref");
  if (existsSync(refFile) && url.includes(readFileSync(refFile, "utf8").trim())) {
    console.error("DEMO_DATABASE_URL apunta al proyecto de verdad: la demo no lo toca.");
    process.exit(1);
  }
  return url;
}

const sql = demo
  ? postgres(demoUrl(), { max: 1, ssl: "require", onnotice: () => {} })
  : postgres(LOCAL_URL, { max: 1, onnotice: () => {} });
try {
  if (demo) {
    await sql.begin(async (tx) => {
      // Las cuentas de la demo se crean en su panel: la primera es la del hogar.
      await tx`
        insert into public.household_members (user_id, display_name)
        select u.id, 'Ana' from auth.users u
        where not exists (select 1 from public.household_members)
        order by u.created_at limit 1`;
      // La contraseña es pública; si alguien la cambia, cada noche vuelve.
      if (process.env.DEMO_PASSWORD) {
        await tx`
          update auth.users
          set encrypted_password = extensions.crypt(${process.env.DEMO_PASSWORD}, extensions.gen_salt('bf'))
          where id in (select user_id from public.household_members)`;
      }
    });
  }
  const [{ members }] = await sql`select count(*)::int as members from public.household_members`;
  if (members === 0) throw new Error("no hay ninguna cuenta: créala antes en el panel de Supabase");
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
