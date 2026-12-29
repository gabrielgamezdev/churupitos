# ADR 0012 — La demo, un recorrido dentro de la misma app

- **Fecha:** 2026-12-29
- **Estado:** aceptada. Sustituye al ADR 0011.

## Contexto
Hace falta enseñar Churupitos sin enseñar las finanzas del hogar: a alguien sin cuenta,
desde el login, o a un amigo, desde el teléfono de uno de los dos (M22). El ADR 0011 lo
resolvía con una instalación aparte (otra base, otro Worker, una acción cada noche), pero lo
que se quería no era una app que funcione: es un **paso a paso**, como un video, solo que en
vivo.

Lo que se descartó:
- **La instalación aparte (ADR 0011):** pide crear y mantener otro proyecto, un secreto en
  la CI y otro Worker para algo que no necesita guardar nada.
- **Una cuenta de demo en la base de verdad:** la separación quedaría en manos de los
  permisos por fila, y un solo fallo enseñaría los datos reales (ADR 0004).
- **Una base entera en el navegador (Postgres en WASM):** daría una demo que funciona, que
  no hace falta, a cambio de varios megas e imitar la API.

## Decisión
1. **La misma app, sin red.** «Ver cómo funciona» (en el login y en Ajustes) marca la
   pestaña como demo y la recarga. En la demo, el cliente de Supabase no hace ninguna
   petición (falla al momento), no lee ni renueva la sesión guardada y la caché no se guarda
   en el teléfono: la de verdad queda intacta.
2. **Los datos, una foto.** `npm run demo:snapshot` recorre las pantallas del recorrido con
   la cuenta de Ana sobre la base local llena por `npm run demo:load`, y guarda la caché de la
   app en `apps/web/src/features/demo/snapshot.json`. La demo la carga antes de pintar nada y
   no la vuelve a pedir. El reloj se queda en el día de la foto, para que fechas y meses
   cuadren con ella.
3. **El recorrido manda.** Un velo lleva la app de pantalla en pantalla y deja a la vista una
   pieza en cada una. Solo se puede ir adelante, atrás o salir.
4. **La foto va a git, así que se fabrica con freno:** el script se niega si la base local
   tiene alguna cuenta, sobre o miembro que no sea de la demo, y el barrido de privacidad la
   revisa en cada commit.

## Consecuencias
- No hay nada que montar ni que mantener fuera del repositorio.
- La demo se ve siempre en el día de su foto (por ejemplo, diciembre de 2026). Si una pantalla
  del recorrido cambia lo que consulta, hay que volver a sacarla: sin la consulta en la foto,
  esa parte saldría con su error de carga.
- Nada de lo que se ve en la demo se puede tocar: no hay escrituras que contener.
