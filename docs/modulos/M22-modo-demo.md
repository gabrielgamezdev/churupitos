# M22 · Modo demo

- **Estado:** en curso (desde 2026-12-29). El plan está aprobado.
- **Objetivo:** poder enseñar Churupitos sin enseñar las finanzas del hogar: la misma app,
  con datos inventados, separada de la de verdad, y un recorrido guiado para quien la ve
  por primera vez.

## Lo que hay

- **Los datos de prueba son dos cuentas y nada más**: para desarrollar se restauran copias
  de la nube, que son datos reales y no pueden salir de `privado/`.
- **La app tiene una sola base**: la de verdad. Abrirla a cualquiera sin cuenta la
  expondría.

## Decisiones

1. **La demo es otra instalación**: un segundo proyecto de Supabase y una segunda
   publicación en Cloudflare, los dos gratis y sin tarjeta (regla 7), con las mismas
   migraciones. La base de verdad nunca la ve nadie sin cuenta.
2. **Un año de datos inventados**, generado por un script del repositorio que pasa por las
   mismas funciones que la app (las reglas se cumplen): cuentas, sobres, cobros con su tasa,
   gastos con su comisión, presupuestos, préstamos entre sobres, cambios de moneda, cuotas
   (alguna en partes), servicios y una meta. Nombres y montos inventados (`ADR 0004`).
3. **Se entra sin escribir nada**: el login de la demo tiene «Entrar a la demo», con una
   cuenta pública. Un aviso fijo dice que los datos son inventados, y la base se rehace
   sola cada noche, así que lo que alguien cambie no dura.
4. **El login de verdad enlaza la demo** con «Ver la demo», solo si se configuró su
   dirección.
5. **Un recorrido guiado** de unos pocos pasos sobre Inicio, que sale solo la primera vez en
   la demo y se puede repetir desde Ajustes (también en la app de verdad).

## Pasos

1. [x] **Los datos inventados**, con su script, en la base local (2026-12-29):
   `supabase/demo/demo-data.sql`, un año que acaba el día en que se corre.
2. [x] **El modo demo en la app**: el aviso, «Entrar a la demo» y «Ver la demo» (2026-12-29),
   según las variables de entorno de cada publicación.
3. [x] **El recorrido guiado** (2026-12-29): seis pasos sobre Inicio; `npm run demo:load` llena
   la base local con la demo.
4. [ ] **Publicarla**: el proyecto y la publicación nuevos (los crea el autor, con la guía
   del README), el reinicio de cada noche y su ADR. Lo del repositorio está (2026-12-29):
   `wrangler.demo.jsonc`, `.github/workflows/demo.yml`, `npm run demo:load -- --demo` y el
   ADR 0011. Falta montarla.
5. [ ] **Enseñársela a alguien.**

Cada paso termina con su commit y con un push.

## Tope de complejidad

- **Pantallas:** ninguna nueva; el recorrido va encima de Inicio.
- **Datos:** ninguno nuevo en la base de verdad.
- **Servicios:** un proyecto de Supabase y una publicación de Cloudflare más, gratis.

## Fuera de M22

- Una demo sin base de datos, en el navegador: haría falta imitar la API entera.
- Que cada visitante tenga su propia copia de la demo: comparten una, que se rehace de noche.
