# M20 · Estadísticas

- **Estado:** en curso (desde 2026-12-28). El plan está aprobado.
- **Objetivo:** que la app responda las preguntas de las finanzas del hogar con lo que ya
  sabe: en qué se fue el dinero, qué sobre presta a cuál, cuánto se va en comisiones y en
  servicios, a qué tasa se cobra y a cuál se compran dólares, cómo va cada sobre en el
  año; lo que ya tiene destino este mes, sin que parezca que hay menos; y metas de ahorro.

## Lo que hay

- **Los datos están todos**: cada asiento desde el histórico del Excel, cada cobro con su
  tasa, cada cambio de moneda, cada préstamo entre sobres, cada comisión y cada servicio.
- **Ninguna pantalla los resume**: las respuestas salieron una vez en el chat, con
  consultas a mano (las comisiones por banco, la diferencia entre la tasa de los cobros y la
  de compra de USDT).
- **La barra de abajo está llena**: una sección nueva no cabe en el teléfono.

## Decisiones

1. **Una pantalla de Estadísticas**, por mes, que se abre desde Inicio (y desde la barra
   lateral en el PC). Cada bloque responde una pregunta, con su respuesta en una frase y,
   si ayuda, un gráfico sencillo.
2. **Las preguntas:** en qué se fue más (por sobre), qué sobre prestó más y cuál pidió
   prestado, cuánto se fue en comisiones (por banco) y en servicios, a qué tasa se cobró y a
   cuál se compraron dólares (y lo que costó la diferencia), y cómo va cada sobre en el año.
3. **Las sumas las hace la base** (`R2`): funciones de lectura que agrupan por mes, sobre y
   moneda; un año de asientos no cabe en una consulta de la app. Las monedas nunca se suman:
   para comparar, el gasto en Bs se pasa a dólares con la tasa de los cobros de ese mes
   (`R8`), y se dice que es aproximado.
4. **Lo que ya tiene destino este mes** (servicios y cuotas por pagar) se dice aparte, debajo
   del total de cada moneda, sin restarlo: el total sigue siendo lo que hay.
5. **Una meta de ahorro** es de un sobre: cuánto y para cuándo, en una moneda. Dice cuánto
   lleva (su saldo en esa moneda) y cuánto toca poner cada mes para llegar.

## Pasos

1. [x] **La base** (2026-12-29): las sumas por mes y sobre (gasto y comisiones), los préstamos entre
   sobres, las tasas de cobros y de cambios, y las metas; con permisos y pruebas.
2. [x] **La pantalla** con las preguntas del mes (2026-12-29). «Otro» no cuenta como gasto del
   hogar: se dice aparte.
3. [x] **Cómo va cada sobre en el año** (2026-12-29).
4. [x] **Lo que ya tiene destino este mes**, en Inicio (2026-12-29): «Por pagar este mes»
   debajo del total, sin restarlo.
5. [x] **Las metas de ahorro** (2026-12-29): en la pantalla del sobre y en Estadísticas.
6. [ ] **En los teléfonos.**

Cada paso termina con su commit y con un push, para probarlo en el teléfono.

## Tope de complejidad

- **Pantallas:** una nueva, Estadísticas; las metas se ponen en la pantalla del sobre.
- **Datos:** una tabla, la de las metas; lo demás se calcula.
- **Gráficos:** barras y líneas sencillas, sin librería salvo que haga falta.

## Fuera de M20

- Proyecciones (cómo acabará el mes a este ritmo): primero, ver lo que pasó.
- Comparar con otros hogares o con la inflación: no hay de dónde sacarlo sin pagar.
