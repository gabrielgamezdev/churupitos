# M19 · Lo que pidió el uso, III

- **Estado:** en curso (desde 2026-12-28). El plan está aprobado.
- **Objetivo:** que registrar y pagar cuesten menos toques, y que las cuotas digan cuánto
  falta: la comisión propuesta, un selector de cuenta más claro, el gasto de un servicio
  enlazado aunque se registre a mano, las cuotas de una compra juntas, una cuota pagada en
  partes y exportar a CSV. Es el primero de cuatro módulos seguidos (M19–M22), en
  `docs/ESTADO.md`.

## Lo que hay

- **La comisión se escribe a mano en cada pago en Bs**, y desde el corte las 101 de los
  bancos en Bs fueron el 0,3 % del pago con un mínimo de Bs 14. Las sueltas (mantenimiento,
  SMS, uso del canal) repiten su monto cada mes en cada cuenta.
- **El selector de cuenta es la lista del sistema**, con las cuentas por moneda: a una de
  las dos personas le abruma. Ya se recuerda la última cuenta usada.
- **Un servicio pagado desde Registrar** (o desde una captura) sigue pendiente: el enlace
  solo se hace con «Pagar».
- **Cada cuota es una deuda suelta:** no se sabe cuántas quedan de una compra.
- **Una cuota se paga entera:** la tienda de cuotas deja pagar una en partes, cada parte a
  la tasa de su día, y hay quien lo hace.
- **No hay forma de sacar los datos** a una hoja de cálculo.

## Decisiones

1. **La comisión de un pago se propone, no se pone sola** (`D4`): en una cuenta en Bs,
   «Agregar comisión» rellena el 0,3 % del pago con un mínimo de Bs 14, y se cambia si no
   es. En una suelta («Es una comisión»), se proponen las habituales de esa cuenta, con su
   monto de la última vez.
2. **El selector de cuenta es una fila**, con la cuenta elegida y su saldo; al tocarla, una
   hoja con «Las de siempre» arriba y las demás por moneda, cada una con su saldo. Nada de
   fichas en el formulario.
3. **Registrar propone enlazar el gasto con su servicio** cuando el concepto coincide con
   uno que está por pagar ese mes, y se puede decir que no.
4. **Las cuotas de una compra van juntas:** «Agregar en cuotas» las agrupa, y cada una dice
   «3 de 6»; la compra, cuántas quedan y cuánto falta. Las de antes se agrupan con una carga
   aparte, con prueba en seco.
5. **Una cuota se paga en partes**, como un cobro (`R18`): cada parte es un gasto con su
   tasa y dice cuánto de la cuota cubre; la cuota va a medias hasta completarse.
6. **Exportar a CSV** desde Ajustes: un mes de movimientos, con su cuenta, sobre y monto.

## Pasos

1. [x] **La comisión propuesta**, en un pago y en una suelta (2026-12-28).
2. [x] **El selector de cuenta**, en Registrar, al pagar, en Mover y en Cobrar (2026-12-28).
3. [x] **Enlazar un gasto con su servicio** al registrar (2026-12-28): por el concepto de su
   último pago o por las palabras de su nombre.
4. [x] **Las cuotas de una compra juntas**, y agrupar las de antes (2026-12-28): las de antes
   se reconocen por concepto, monto y moneda creados en el mismo instante.
5. [x] **Pagar una cuota en partes** (2026-12-28), en su moneda o en otra, con lo que cubre
   cada parte.
6. [x] **Exportar a CSV** (2026-12-28): un mes, desde Ajustes.
7. [ ] **En los teléfonos.**

Cada paso termina con su commit y con un push, para probarlo en el teléfono.

## Tope de complejidad

- **Pantallas:** ninguna nueva; una hoja para elegir la cuenta.
- **Datos:** el grupo de las cuotas, y lo que cubre cada parte de una cuota.

## Fuera de M19

- Las estadísticas, «disponible» y las metas: son M20.
- Los avisos en el teléfono: son M21.
- El modo demo: es M22.
