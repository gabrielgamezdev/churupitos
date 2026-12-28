# M17 · Pulido visual y escritorio

- **Estado:** cerrado el 2026-12-28 (empezó el 2026-12-27). Congelado: lo que siga vigente
  vive en `docs/DESIGN_SYSTEM.md`, `docs/TRAMPAS.md`, `.claude/skills/` y el código.
- **Objetivo:** que Churupitos se vea y se sienta mucho mejor: un sistema de movimiento,
  una paleta nueva que se elige, microinteracciones con motivo, transiciones entre
  pantallas y un escritorio de verdad. El autor acepta que el diseño cambie del todo.

## Lo que hay

- **En el PC es una columna de teléfono:** todo el contenido mide como mucho 448 px, en
  medio de la pantalla, con la barra de secciones abajo.
- **No hay un sistema de movimiento:** ninguna curva ni duración compartida; cada
  animación es la de su componente.
- **El color tiene buena base:** tokens con su valor claro y oscuro, y el contraste medido;
  pero una sola paleta, y el tema solo sigue al teléfono.
- **Referencias del autor:** galerías de navegación, bento, 404 y transiciones; reglas de
  movimiento (escalonado, salidas más cortas, nada desde 0, `scale(0.97)` al pulsar); una
  lista de rasgos de «hecho con IA»; y una lista de seguridad antes de publicar.

## Decisiones (2026-12-27)

1. **Las guías de movimiento de Emil Kowalski entran en el proyecto** (`.claude/skills/`,
   MIT, con su licencia): `emil-design-eng`, `improve-animations`, `choreograph`,
   `gestures` y `mobile-native`. Se descartan impeccable (un hook que corre sin permiso,
   descargas y telemetría), taste-skill (para webs de marketing), unslop (licencia que
   obliga a citar en cada uso), Playwright MCP y Figma MCP.
2. **Movimiento con tokens:** curvas y duraciones compartidas en el CSS; desplegables de
   150–250 ms, salidas más cortas que las entradas, nada que aparezca desde 0, `scale(0.97)`
   al pulsar, escalonado de 30–50 ms solo al cargar, y el movimiento reducido en todo.
3. **Paletas que se eligen:** varias, en la galería y en Ajustes, junto al tema (claro,
   oscuro o el del teléfono). El color sigue sin decir nada él solo.
4. **Microinteracciones con motivo:** pestañas con indicador que se desliza, mantener para
   confirmar lo que no tiene «Deshacer», «Guardar» con progreso y vibración opcional,
   esqueleto que se funde, hojas que se cierran arrastrando y estirar con resistencia.
5. **Transiciones entre pantallas**, cortas, y el mismo elemento que se expande.
6. **Escritorio y tablet:** barra lateral, Inicio en cuadrícula, Presupuesto en dos
   columnas, Registrar y las hojas como paneles, y efectos de ratón solo con ratón.
7. **Detalles:** página 404 propia, el título de cada pantalla, sin indexar en buscadores,
   el contraste medido de la paleta nueva y una revisión contra los rasgos de «hecho con
   IA».

## Pantallas

Solo una nueva: la 404. Cambian todas las demás.

## Hecho cuando

- En el teléfono se siente rápida y cuidada, y en el PC aprovecha la pantalla.
- El autor elige su paleta y su tema en Ajustes.
- El contraste de cada paleta cumple, y el movimiento reducido apaga lo que se mueve.
- `npm run check` en verde, en local y en la CI.

## Pasos

1. [x] **Plan aprobado** por el autor (2026-12-27).
2. [x] **Las guías en el proyecto** y los tokens de movimiento, sombra, borde y radio
   (2026-12-27): con ellos, los botones que se hunden al pulsar, las tarjetas de moneda
   con su marca redonda, las filas con el emoji de su sobre y la píldora de la barra.
3. [x] **Paletas y tema** (2026-12-27): Bosque, Lima, Cacao y Grafito, cada una con su claro
   y su oscuro, y el tema del teléfono, claro u oscuro, en Ajustes y en la galería. Una
   prueba mide el contraste de las cuatro leyendo el CSS.
4. [x] **Microinteracciones** (2026-12-27): el relieve de las pestañas que se desliza, el
   interruptor elástico y «Vibrar al guardar» en Ajustes, «Guardar» con su círculo que gira,
   el aviso que sale más deprisa de lo que entra, estirar con resistencia, las hojas con la
   curva de cajón que se cierran arrastrando, el esqueleto que se funde y el escalonado de
   Inicio al abrir. Mantener para confirmar no hizo falta: todo lo que se borra tiene
   «Deshacer».
5. [x] **Transiciones entre pantallas** (2026-12-27): con las View Transitions del navegador,
   entrar llega desde la derecha y volver desde la izquierda, las secciones se funden y los
   formularios suben y bajan; la barra se queda quieta y la cifra de la tarjeta de moneda
   viaja a su pantalla.
6. [x] **Escritorio y tablet** (2026-12-27): desde 768 px, la barra lateral con «Registrar»
   arriba y Ajustes al pie, la columna más ancha (y un formulario, menos), las monedas de
   Inicio lado a lado, Presupuesto en dos columnas desde 1024 px y las hojas como panel a la
   derecha. Con ratón, la mano en lo que se pulsa.
7. [x] **Detalles** (2026-12-27):
   - Una 404 propia, y cada pantalla con su título en la pestaña y en las apps recientes.
   - Fuera de los buscadores: robots.txt, la meta `robots` y la cabecera `X-Robots-Tag`.
     Con ella, en `_headers`: sin incrustarse (`X-Frame-Options`), `nosniff`, sin referer
     y HSTS. Una CSP queda fuera: la lectura de capturas y el script del tema la harían
     delicada, y probarla pide el despliegue real.
   - El contraste lo mide una prueba (paso 3).
   - El login no dice qué correos existen: un correo que no existe y una contraseña mala
     dan el mismo «Correo o contraseña incorrectos», el registro está cerrado y «recuperar»
     responde igual a los dos (probado en local; en la nube, «Allow new users to sign up»
     está apagado en el panel, confirmado el 2026-12-27).
   - Contra los rasgos de «hecho con IA»: sin franjas de color (se quitaron en el paso 2),
     sin efecto cristal, sin numeración decorativa ni flechas de adorno (los chevrons solo
     en filas que llevan a otra pantalla), nada que parpadee sin actividad (el esqueleto
     solo mientras carga) y sin fundidos repetidos (solo al llegar en lugar de un esqueleto
     o al abrir la app). Privacidad, términos y cookies no aplican: es de dos personas, sin
     cookies propias ni analítica.
   - De paso: la barra de abajo volvió a ocupar todo el ancho (se había encogido en el
     paso 6).
8. [x] **En los teléfonos y en el PC** (2026-12-28): lo usaron en los dos teléfonos sin
   notar nada raro. La barra de abajo encogida, que se vio en el teléfono, se arregló en el
   paso 7.

Cada paso termina con su commit y con un push, para probarlo en el teléfono.

## Tope de complejidad

- **Pantallas:** una nueva, la 404.
- **Datos:** nada en la base; el tema, la paleta y la vibración se guardan en cada aparato.
- **Dependencias:** ninguna librería de animación salvo que un gesto la necesite.

## Fuera de M17

- Un menú que se abre desde el «+»: hoy abre Registrar con un toque, y un menú añade un
  paso.
- Buscar movimientos: es una función, no un cambio de aspecto.
- El efecto cristal: le quita contraste al texto.
