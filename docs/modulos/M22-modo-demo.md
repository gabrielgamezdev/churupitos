# M22 · Modo demo

- **Estado:** en curso (desde 2026-12-29).
- **Objetivo:** poder enseñar Churupitos sin enseñar las finanzas del hogar: un paso a paso
  por la app, con datos inventados, como un video pero en vivo. A quien no tiene cuenta,
  desde el login, o a un amigo, desde Ajustes.

## Lo que hay

- **Los datos de prueba son dos cuentas y nada más**: para desarrollar se restauran copias
  de la nube, que son datos reales y no pueden salir de `privado/`.
- **La app tiene una sola base**: la de verdad. Abrirla a cualquiera sin cuenta la
  expondría.

## Decisiones

1. **Dentro de la misma app, sin red** (ADR 0012, que sustituye al 0011): «Ver cómo
   funciona», en el login y en Ajustes, recarga la app en modo demo. No pide nada a la base,
   no toca la sesión ni la caché de verdad, y al salir vuelve de donde se entró.
   Primero se planeó como una instalación aparte, con su base y su Worker (ADR 0011), pero lo
   que se quería no era una demo que funcione, sino el paso a paso.
2. **Un año de datos inventados**, generado por un script del repositorio que pasa por las
   mismas funciones que la app (las reglas se cumplen): cuentas, sobres, cobros con su tasa,
   gastos con su comisión, presupuestos, préstamos entre sobres, cambios de moneda, cuotas
   (alguna en partes), servicios y una meta. Nombres y montos inventados (`ADR 0004`).
3. **De ese año, una foto** de lo que ven las pantallas del recorrido, que va dentro de la
   app. El reloj de la demo se queda en el día de la foto.
4. **Un recorrido de doce pasos**: Inicio, «Para revisar», los sobres, una meta, Registrar,
   los cobros y el reparto del presupuesto, deudas, servicios y Estadísticas. Un velo deja a
   la vista una pieza y dice qué es; solo se puede ir adelante, atrás o salir.

## Pasos

1. [x] **Los datos inventados**, con su script, en la base local (2026-12-29):
   `supabase/demo/demo-data.sql` y `npm run demo:load`, un año que acaba el día en que se
   corre.
2. [x] **La demo dentro de la app** (2026-12-29): la entrada en el login y en Ajustes, el
   aviso, la app sin red, el reloj quieto y la foto (`npm run demo:snapshot`).
3. [x] **El recorrido guiado** (2026-12-29): los doce pasos, de pantalla en pantalla.
4. [ ] **Enseñársela a alguien** desde el teléfono, y ver si se entiende sin explicarla.

Cada paso termina con su commit y con un push.

## Tope de complejidad

- **Pantallas:** ninguna nueva; el recorrido va encima de las que hay.
- **Datos:** ninguno nuevo en la base de verdad.
- **Servicios:** ninguno nuevo.

## Fuera de M22

- Una demo que funcione (registrar, borrar): haría falta una base para cada visitante.
- Que la foto se rehaga sola: se saca a mano cuando cambia una pantalla del recorrido.
