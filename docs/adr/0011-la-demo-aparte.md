# ADR 0011 — La demo, en una instalación aparte

- **Fecha:** 2026-12-29
- **Estado:** sustituida por el ADR 0012 (2026-12-29), antes de montarse

## Contexto
El repositorio es público y sirve de portafolio, pero la app solo enseña las finanzas del
hogar, y solo a sus dos cuentas. Para enseñarla hace falta una versión con datos
inventados en la que se entre sin cuenta propia (M22).

Lo que se descartó:
- **Una cuenta de demo en la base de verdad:** la separación quedaría en manos de los
  permisos por fila, y un fallo en uno solo enseñaría los datos reales (ADR 0004).
- **Una demo sin base, en el navegador:** habría que imitar la API y las funciones de la
  base, y lo que se enseña dejaría de ser la app.
- **Una copia de la demo por visitante:** necesita un servidor que las cree y las borre, y
  la regla 7 deja a Cloudflare solo con estáticos.

## Decisión
1. **Otra instalación entera:** un segundo proyecto gratis de Supabase, sin tarjeta, con
   las mismas migraciones, y un segundo Worker de Cloudflare que construye la misma app con
   `VITE_DEMO_MODE=true` (`wrangler.demo.jsonc`, solo estáticos; la guardia de costos
   revisa los dos archivos). La base de verdad no la toca nada de la demo.
2. **Una cuenta pública:** su correo y su contraseña van en la app de la demo, que entra con
   un botón. No es un secreto: solo abre datos inventados.
3. **Cada noche, la base se rehace** desde GitHub Actions (`.github/workflows/demo.yml`):
   le aplica las migraciones de `main`, la vacía y la llena con el año inventado de
   `supabase/demo/demo-data.sql`, que pasa por las mismas funciones que la app. También
   devuelve la contraseña pública, por si alguien la cambió.
4. **Un solo secreto en la CI, `DEMO_DATABASE_URL`**, que abre la base de la demo y nada
   más. No tiene nada personal (la lista de nombres sigue fuera de la CI, ADR 0006).
5. **Tres frenos contra vaciar la base de verdad:** tiene la marca del corte y
   `reset_imported_data` se niega; el script no acepta la URL del proyecto enlazado; y la
   CI no tiene ninguna credencial de la base de verdad.

## Consecuencias
- Lo que un visitante cambia dura hasta la noche, y lo ven los demás visitantes. Se avisa
  en cada pantalla.
- Un abuso de la cuenta pública solo puede agotar los límites gratis de la demo: sin
  tarjeta, se corta, no se cobra (ADR 0007). La de verdad no se entera.
- Al usarse cada noche, la base de la demo no se duerme por inactividad, como hacen los
  proyectos gratis de Supabase sin uso.
- Mantenerla al día no cuesta nada: cada push a `main` publica también la demo, y cada noche
  recibe las migraciones.
