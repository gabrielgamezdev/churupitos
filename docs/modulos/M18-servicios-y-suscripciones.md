# M18 · Servicios y suscripciones

- **Estado:** cerrado el 2026-12-28 (empezó ese mismo día). Congelado: lo que siga vigente
  vive en `docs/DOMINIO.md` (`R23`), `docs/DESIGN_SYSTEM.md`, el código y las migraciones.
- **Objetivo:** que los servicios y las suscripciones de cada mes (el streaming, el
  almacenamiento en la nube, el internet, el plan del teléfono…) tengan su sitio: saber
  cuáles hay, cuánto se va en ellos, cuáles faltan por pagar este mes, y que ninguno se
  quede sin cobrar por no tener el dinero a mano.

## Lo que hay

- **Se anotan en Deudas, o no se anotan:** una deuda es un monto con fecha que se paga una
  vez. Un servicio se repite cada mes, así que había que crearlo de nuevo cada vez.
- **En el libro se ven claros:** casi todos salen de la misma cuenta y del mismo sobre, el
  mismo día de cada mes, y varios de esa celda se cobran casi a la vez.
- **Algunos tienen el precio en dólares y se pagan en bolívares** (el internet, el plan
  del teléfono): el monto en bolívares cambia cada mes.
- **Alguno lo paga el hogar con dinero de otro**, que lo pasa para eso y va en «Otro»
  (`R11`): hay que acordarse de pedírselo antes del cobro.

## Decisiones

1. **Un servicio** tiene nombre, precio en una moneda, cada cuánto se cobra (cada mes o
   cada año), el día del cobro, el mes del primer cobro y, si el dinero lo pone otra
   persona, quién. Puede llevar una cuenta y un sobre de partida, pero no los fija.
2. **Cada cobro es un mes del servicio**, pagado o pendiente. Está pagado si tiene un gasto
   enlazado o se marcó pagado sin gasto; se calcula, no se guarda (como `R18`).
3. **Pagar es como pagar una deuda** (`R17`): registra el gasto y lo enlaza en un paso. El
   gasto manda: borrarlo deja el mes pendiente, y su monto es lo pagado, aunque sea en otra
   moneda que el precio.
4. **Dónde se paga es flexible:** «Pagar» propone la cuenta y el sobre de la última vez (o
   los de partida) y se pueden cambiar ahí mismo; los avisos de saldo miran ese sitio.
5. **Dar de baja guarda la historia:** desde ese día no se esperan más cobros, y se puede
   reactivar. Solo se borra lo que nunca se pagó (como `R20`).
6. **Vive dentro de Deudas**, como una segunda vista: «Deudas · Servicios». La barra de
   abajo no admite otra pestaña.
7. **Los avisos van a «Para revisar»:** lo que se cobra en los próximos 3 días y no está
   pagado, la celda que no alcanza para lo que se le cobra este mes, y el dinero de otro
   que todavía no llegó.

## Pantallas

Ninguna sección nueva: la vista Servicios dentro de Deudas, y su formulario.

## Pasos

1. [x] **La base** (2026-12-28, `R23`): los servicios, el enlace de cada gasto con su mes,
   lo marcado sin gasto, el calendario de cada mes, permisos por fila y pruebas; en la nube,
   y en las copias.
2. [x] **La vista Servicios** (2026-12-28): lo del mes por fecha, lo pagado con ✅, cuánto se va al mes
   y al año; crear, corregir, dar de baja y reactivar.
3. [x] **Pagar** desde la lista, y «Ya está pagado» sin gasto (2026-12-28). Registrar paga
   una deuda o un mes de un servicio con la misma pieza (`Paying`).
4. [x] **Los avisos** en «Para revisar» (2026-12-28). En otra moneda que el precio, la celda
   cuenta con lo pagado la última vez; sin eso, no se avisa.
5. [x] **En Planear:** cuánto necesita cada sobre para sus servicios ese mes (2026-12-28):
   los de precio en dólares, porque el plan es en dólares.
6. [x] **La carga inicial** (2026-12-28): nueve servicios del hogar, siete con su pago de
   diciembre enlazado y dos que empiezan en enero; con copia de la base antes, prueba en seco,
   la lista aprobada por el autor y los saldos de todas las celdas iguales antes y después.
7. [x] **En los teléfonos** (2026-12-28): el autor lo da por bueno.

Cada paso termina con su commit y con un push, para probarlo en el teléfono.

## Tope de complejidad

- **Pantallas:** ninguna sección nueva; una vista y un formulario.
- **Datos:** dos tablas (los servicios y lo marcado sin gasto) y el enlace en el gasto.
- **Sin notificaciones del sistema:** los avisos viven en la app.

## Fuera de M18

- Avisos fuera de la app (notificaciones del teléfono): piden un servidor que mande.
- Adivinar qué gasto paga qué servicio por su concepto: el enlace es explícito.
- Precios que cambian solos con la tasa: el precio se corrige a mano cuando cambia.
