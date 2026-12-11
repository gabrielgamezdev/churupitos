# M16 · Cobros en partes

- **Estado:** cerrado el 2026-12-11 (empezó ese mismo día). Congelado: lo que siga vigente
  vive en `docs/DOMINIO.md` (`R18`), `docs/DESIGN_SYSTEM.md`, el código y las migraciones.
- **Objetivo:** que un ingreso esperado se cobre en varias partes, cada una con su tasa, y
  que Presupuesto diga cuánto llegó y cuánto falta.

## Lo que hay

- **Cada ingreso esperado admite un solo cobro:** la base rechaza el segundo («Ese ingreso
  ya está cobrado»), y con el primero sale ✅ aunque solo haya llegado una parte.
- **Pasó en diciembre:** un ingreso llegó en dos partes. La segunda se registró como
  ingreso suelto, y el sobre al que le faltaba sigue sin ✅ en el plan.
- **La segunda parte trajo además un aumento:** llegó más de lo esperado.
- **De los 81 cobros desde enero, 80 reconocen justo lo esperado:** contar el ✅ cuando lo
  cobrado llega a lo esperado no cambia ningún mes pasado.

## Decisiones (2026-12-11)

1. **Un ingreso se cobra en una o varias partes.** Cada parte es un cobro, con su cuenta,
   su fecha y su tasa (`R8`).
2. **✅ cuando lo cobrado en dólares llega a lo esperado.** Antes, ⏳ con lo que llegó y lo
   que falta («Llegaron $X · faltan $Y»).
3. **«Cobrar» sigue mientras falte algo:** propone reconocer lo que falta y a cada sobre lo
   que le falta, sin pasar de lo que este ingreso le pone (`R22`) menos lo que ya le dio.
4. **Un cobro que trae más de lo esperado se guarda y lo dice** («$X más de lo esperado»),
   sin rechazarlo. Si el aumento se sabe antes, se sube lo esperado en el plan y Cobrar lo
   propone solo.
5. **En Presupuesto, el ingreso enseña cada parte** con su fecha, su cuenta y su tasa, y cada
   una se corrige desde su movimiento.
6. **En la base:** sin la regla de un solo cobro; una vista con los cobros de cada ingreso, y
   el resumen de ingresos suma los suyos. Las columnas de antes siguen, para que la versión
   publicada funcione hasta que cada teléfono se actualice.
7. **Cambia el dominio:** el ingreso esperado (§3) y `R18`.

## Pantallas

Ninguna nueva: cambian Presupuesto (los ingresos y sus totales), Cobrar e Inicio.

## Hecho cuando

- Cobran un ingreso en dos partes, y hasta la segunda Presupuesto dice cuánto falta.
- El ingreso de diciembre que llegó en dos partes queda con sus dos cobros, y su sobre ✅.
- `npm run check` en verde, en local y en la CI, y las pruebas de la base en la nube.

## Pasos

1. [x] **Plan aprobado** por el autor (2026-12-11).
2. [x] **La base** (2026-12-11, también en la nube): varios cobros por ingreso, la vista de
   los cobros, el resumen y sus pruebas. Antes, una copia de la nube, restaurada en local.
3. [x] **La app** (2026-12-11): Presupuesto, Cobrar, Inicio y los totales. Con la copia de
   la nube en local, diciembre se arregló como lo hará el autor: Cobrar propone lo que
   falta, avisa de lo que pasa de lo esperado y, con el plan subido, lo propone solo.
4. [x] **Diciembre** (2026-12-11, desde la app, por el autor): lo esperado y el plan subidos,
   y la segunda parte como cobro. El ingreso queda ✅ con sus dos cobros, cada uno con su
   tasa, y el mes cuadra.
5. [x] **En los teléfonos** (2026-12-11): el autor arregló diciembre con la app, y preparó
   enero con el aumento repartido entre sus dos ingresos.

Cada paso termina con su commit y con un push, para probarlo en el teléfono.

## Tope de complejidad

- **Pantallas:** ninguna nueva.
- **Datos:** nada nuevo en las tablas; una vista nueva y el resumen de ingresos cambia.

## Fuera de M16

- Anotar en el plan que un ingreso llega en partes, o en cuántas: se sabe al cobrar.
- Cambiar lo esperado de los meses siguientes: se hace al preparar cada mes.
