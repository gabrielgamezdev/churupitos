# Design system

**La autoridad del diseño de Churupitos**: cómo se ve y cómo habla la app. Si un valor
de aquí no coincide con el CSS de la app (`apps/web/src/styles.css`), es un error. La
**galería** de la app (`/gallery`, enlazada desde el inicio) enseña los colores, los
tipos y los componentes de verdad, con datos inventados y en los dos temas.

Los ejemplos son inventados: «Banco A», sobres genéricos y cifras redondas (regla 1).

---

## Principios

- **Como el Excel, pero sin teclear.** Las mismas palabras (cuenta, sobre, «Otro»,
  restante), los mismos emoji de los sobres y las mismas cifras. La app calcula sola lo
  que el Excel obligaba a teclear.
- **El signo manda, el color acompaña.** Un importe se entiende por su signo; el color
  ayuda a verlo de un vistazo, pero nunca es lo único que lo dice.
- **Cada moneda por su lado.** Bolívares y dólares nunca se suman ni se pintan en una
  sola cifra (DOMINIO.md, `R1`).
- **Un descubierto no es un error.** Un saldo por debajo de cero está pendiente de
  cubrir (`R6`): se marca con calma, sin alarmas.
- **Se mueve lo que tiene un motivo** (M17): responder al dedo, decir de dónde viene algo o
  que cambió de estado. Lo que se ve muchas veces al día se mueve poco y rápido, o nada.

## Cifras

- Formato venezolano: punto para los miles, coma para los céntimos, siempre dos
  decimales, y el símbolo delante con un espacio: `Bs 12.500,00`, `$ 340,00`. barrido:permitido (cifra inventada)
- **Movimiento:** con signo siempre, el menos tipográfico (`−`, no `-`) y delante del
  símbolo: `+Bs 400,00`, `−Bs 320,00`. Lo que entra, en `money-in`; lo que sale, en el color
  del texto: el signo ya lo dice, el rojo queda para los errores y el ámbar del descubierto
  destaca más (M7).
- **Saldo:** sin signo y en `ink`. Por debajo de cero, en `overdrawn`, con su `−` y la
  etiqueta «Descubierto» donde quepa.
- Toda cifra va con números tabulares, para que los céntimos queden en columna.
- Las cifras salen de céntimos enteros y se pintan con `formatMoney` (`src/lib/money.ts`),
  sin pasar nunca por un decimal (ADR 0002).

## Color

Cada color es un token con su valor en claro y en oscuro. Los componentes solo usan
tokens, así que nunca preguntan en qué tema ni en qué paleta están. Esta tabla es la paleta
**Bosque**, la de siempre; las otras, abajo en «Temas y paletas».

| Token | Claro | Oscuro | Para qué |
|---|---|---|---|
| `surface` | `#f3f6f3` | `#0b100d` | Fondo de cada pantalla: un verde casi blanco, o casi negro |
| `surface-raised` | `#ffffff` | `#141b17` | Tarjetas, listas y hojas sobre `surface` |
| `surface-sunken` | `#e8eee9` | `#070b09` | Campos, la fila tocada y el esqueleto de carga |
| `hairline` | `ink` al 10 % | `ink` al 10 % | Separadores, semitransparentes para verse igual de finos sobre cualquier fondo. Decorativo: nunca lo único que distingue algo |
| `line-strong` | `#7a8c82` | `#62756b` | Bordes de controles |
| `ink` | `#13201a` | `#e7eee9` | Texto principal y saldos |
| `ink-muted` | `#52645a` | `#9fb1a7` | Lo secundario: fechas, sobres, restantes, notas |
| `brand` | `#065f46` | `#3ed69c` | El verde del sobre del icono: acciones, enlaces, foco y la moneda Bs |
| `on-brand` | `#ffffff` | `#05261a` | Texto sobre un relleno `brand` |
| `accent` / `on-accent` | = `brand` / `on-brand` | = `brand` / `on-brand` | El relleno de lo que se pulsa para avanzar (el ＋, «Guardar») y su texto. Una paleta puede darle su propio color (M17) |
| `brand-soft` | `#d5efe1` | `#0f3628` | Fondo tintado detrás de texto `brand` |
| `coin` | `#fbbf24` | `#fbbf24` | El dorado de la moneda del icono. Solo el icono y la portada |
| `money-in` | `#11743a` | `#4ade80` | Importe de lo que entra, con su `+` |
| `danger` | `#b42318` | `#f87171` | Errores y deudas vencidas. Nunca un importe que sale |
| `overdrawn` | `#a14a07` | `#fbbf24` | Saldo por debajo de cero |
| `overdrawn-soft` | `#fdebd5` | `#3a2a07` | Fondo de la etiqueta «Descubierto» |
| `third-party` | `#5c6470` | `#a7adb8` | El dinero de «Otro», que no es del hogar (`R11`): un gris neutro, siempre con su borde punteado |
| `third-party-soft` | `#eceef1` | `#22262d` | Fondo de la etiqueta de «Otro» |
| `ves` | `#2e5aac` | `#8fa8f5` | Identidad de los bolívares: la etiqueta «Bs», el símbolo del monto y el borde de su tarjeta |
| `ves-soft` | `#e7edf8` | `#1e2a45` | Fondo de la etiqueta «Bs» |
| `usd` | `#6e46b0` | `#c3a6f2` | Identidad de los dólares: la etiqueta «$», el símbolo del monto y el borde de su tarjeta |
| `usd-soft` | `#efe9f8` | `#2c2342` | Fondo de la etiqueta «$» |
| `focus-ring` | = `brand` | = `brand` | Anillo de foco: 2px sólidos, separados 2px del control |
| `scrim` | `ink` al 45 % | negro al 60 % | El velo que oscurece la pantalla detrás de una hoja |

- Entre los importes, `money-in` es **solo para lo que entra**: un saldo positivo y lo
  que sale nunca llevan color.
- **Bs en azul y $ en violeta** (M7), solo en su etiqueta, el símbolo del monto y la
  marca redonda de su tarjeta: nunca en la cifra. Así la moneda se reconoce de un vistazo y ni
  se confunde con la marca (antes Bs era `brand`) ni el $ con el ámbar del descubierto
  (antes era dorado). Medidos: dan al menos 5,5:1 sobre sus fondos en los dos temas.
- Sobre un relleno `brand`, el texto es `on-brand`, nunca un blanco escrito a mano.
- `coin` nunca es texto ni un estado.
- En el código, cada token es una clase de Tailwind: `bg-surface`, `text-ink-muted`,
  `border-hairline`… Los componentes de shadcn usan sus propios nombres (`primary`,
  `muted-foreground`…), que apuntan a estos; el código propio usa los de esta tabla.
  `destructive` es `danger`: el rojo de los errores.

## Temas y paletas

**El tema** (M17) se elige en Ajustes: el del teléfono, que es el de siempre, claro u
oscuro. **La paleta**, también, entre cuatro; cada una con su claro y su oscuro:

| Paleta | Cómo es |
|---|---|
| **Bosque** | La de siempre: el verde del sobre del icono sobre un blanco verdoso; en oscuro, un verde casi negro |
| **Lima** | Lo que se pulsa, en verde lima con texto verde bosque, al estilo de las apps de dinero; el resto, verde bosque sobre gris verdoso |
| **Cacao** | Crema y chocolate, con el verde de la marca. Los botones, de chocolate; en oscuro, de crema |
| **Grafito** | Grises neutros, sin tinte. Los botones, negros; en oscuro, blancos. El verde, solo donde dice algo |

- Las cuatro cambian solo los tokens: los componentes son los mismos. Las monedas siguen en
  azul (Bs) y violeta ($), y el descubierto en ámbar, con el tono ajustado a cada fondo.
- Se guardan en cada aparato, no en la base: son de quien mira. `index.html` las aplica
  antes de pintar, sin un destello del tema de antes, y la barra del sistema toma el color
  del fondo que se ve.
- En el CSS, cada color se escribe una vez con sus dos valores (`light-dark()`); `data-theme`
  fija el tema y `data-palette` la paleta, en <html> o en un contenedor (las vistas
  previas de Ajustes y de la galería). Por eso los componentes no usan la variante `dark:`.
- **El contraste de cada paleta lo mide una prueba** (`src/styles-contrast.test.ts`), que
  lee el propio CSS: una paleta que no cumpla no pasa el check.

## Tipografía

Una sola familia: **Geist**, variable, la que ya carga la app (`@fontsource-variable/geist`).

| Estilo | Tamaño / interlineado | Peso | Para qué |
|---|---|---|---|
| `display-amount` | 32 / 38 px, −0,02 em | 650 | La cifra protagonista, una por pantalla: el saldo grande (en el inicio, uno por tarjeta de moneda), el monto en Registrar y el total de un movimiento en su hoja |
| `title` | 20 / 26 px, −0,01 em | 600 | El título de una pantalla |
| `heading` | 16 / 22 px | 600 | Secciones y el nombre de una moneda en su tarjeta |
| `body` | 15 / 22 px | 400 | El concepto de un movimiento y el texto corrido |
| `amount` | 15 / 22 px | 600 | El importe de un movimiento y el saldo de una cuenta en una lista |
| `amount-small` | 13 / 18 px | 500 | El restante después de un movimiento |
| `caption` | 13 / 18 px | 400 | Notas y datos secundarios, en `ink-muted` |
| `label` | 12 / 16 px, +0,02 em | 600 | Etiquetas (Bs, $, Otro, Descubierto, Comisión) y encabezados de día |

Cada estilo es una clase: `text-display-amount`, `text-title`… Toda la app usa números
tabulares.

## Espacio y forma

- **Rejilla de 4 px:** `space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 ·
  `space-5` 20 · `space-6` 24 · `space-8` 32. Es la escala de Tailwind: `p-4` = 16 px.
- Cada pantalla deja `space-4` a los lados y `space-6` entre secciones.
- **En una tablet o en el PC** (desde `md`, 768 px; M17): las secciones van en una barra a
  la izquierda (`--sidebar-width`, 15 rem) y abajo no queda barra (`--tab-bar-height` = 0).
  La columna se ensancha a `max-w-2xl`, con `space-8` a los lados; un formulario, solo a
  `max-w-lg`. Inicio pone las dos monedas lado a lado, y Presupuesto, desde `lg`, va en dos
  columnas: ingresos y cuadre a la izquierda, el plan a la derecha. Con ratón, lo que se
  pulsa lleva la mano.
- **`tap` = 48 px:** el alto mínimo de todo lo que se toca. Es una app para el pulgar.
  En el código, `h-tap`, `min-h-tap` y `size-tap`.
- **Radios:** `radius-sm` 6 px en etiquetas; `radius-md` 12 px en botones, campos y el
  selector de mes; `radius-lg` 16 px en bloques pequeños; `radius-xl` 20 px en tarjetas y
  listas; `radius-pill` en el aviso de sin conexión, la píldora de la barra y los círculos.
  En el código, `rounded-sm`, `-md`, `-lg`, `-xl` y `-full`.
- **Radio concéntrico** (M17): lo que va dentro de algo redondeado lleva el radio de fuera
  menos el relleno que los separa. La opción elegida de `Segmented` (12 − 4 = 8 px).
- **Sombra** (M17), en capas suaves: un filo y tres sombras que se abren, como la luz de
  verdad. `shadow-card` en tarjetas y listas, apenas levantadas del fondo; `shadow-overlay`
  en lo que flota encima (el ＋, una hoja, un aviso). Nada más flota: un botón flotante
  taparía la columna de los importes. En oscuro no se ve una sombra: queda el filo claro.

## Movimiento

Las reglas son las de las guías de Emil Kowalski (`.claude/skills/`): se anima lo que tiene
un motivo, con `transform` y `opacity`, y lo que se ve cien veces al día no se anima.

| Token | Valor | Para qué |
|---|---|---|
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Entrar y salir. La de CSS es demasiado blanda |
| `ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Lo que se mueve dentro de la pantalla |
| `ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Las hojas que suben, como en iOS |
| `--dur-press` | 160 ms | Pulsar: lo pulsado se hunde (`scale(0.97)`) en cuanto baja el dedo |
| `--dur-fast` | 150 ms | Lo pequeño: un indicador, el fondo de una fila |
| `--dur-base` | 200 ms | Lo normal: un desplegable, un cambio de estado |
| `--dur-slow` | 300 ms | Lo primero que se ve al abrir la app (`animate-rise`), y lo estirado que vuelve a su sitio |
| `--dur-sheet` | 450 ms | Una hoja que sube, con `ease-drawer`; baja en `--dur-slow` |
| `animate-reveal` | `--dur-base` | Lo que llega en lugar de su esqueleto: se aclara, sin moverse |

- **Nunca `ease-in`**, nunca `transition: all` y nada aparece desde `scale(0)`: desde 0,95.
- **Cerrar es más rápido que abrir:** la salida usa la duración de un escalón más corto.
- **Movimiento reducido:** se quita lo que se desplaza y queda lo que se aclara.
- Los efectos al pasar el ratón solo existen con ratón (`hover:` de Tailwind ya lo cuida).
- **Lo que se mueve con un motivo** (M17): el relieve de `Segmented` se desliza a la opción
  elegida; la bola de `Switch` se estira mientras se pulsa; «Guardar» enseña un círculo
  que gira (`pending`); el aviso entra subiendo y sale bajando, más deprisa; estirar para
  actualizar cuesta cada vez más, sin tope en seco, y al soltar vuelve a su sitio. Al abrir
  la app, los bloques de Inicio suben uno tras otro, a 50 ms; al volver a Inicio, ya están.
- **Entre pantallas** (View Transitions del navegador; el tipo lo decide
  `src/lib/screen-transition.ts`): entrar en algo llega desde la derecha y volver, desde la
  izquierda; cambiar de sección se funde; un formulario sube desde abajo, como el ＋, y baja
  al salir. La de antes se va en `--dur-fast` y la nueva llega en `--dur-slow`, con 24 px
  de recorrido como mucho. La barra de secciones se queda quieta, y la cifra de una tarjeta
  de moneda viaja a la cabecera de su pantalla. Cambiar de mes o de filtro no se anima; con
  menos movimiento, todo se funde.
- **La vibración al guardar:** un toque de 15 ms cada vez que una escritura sale bien, si el
  teléfono vibra y no se apagó en Ajustes. Se guarda en cada aparato.
- **Borrar no pide mantener pulsado:** todo lo que se borra tiene «Deshacer» (M7), que es
  mejor que hacer esperar antes.

## Componentes

Cada uno lee de la base; ninguno calcula un saldo (`R2`).

Las piezas de base ya están en `apps/web/src/components/`: `Money`, `EnvelopeChip`,
`List` y `ListRow`, `Screen` (el marco de cada pantalla, con `PullToRefresh` para
estirar y recargar), `ScreenHeader`, `Toaster` (el aviso de abajo), `ProgressBar`, `StatusBadge`, `Field` y `AmountInput` (los campos de los
formularios; el monto, escrito como en un cajero) y los estados (`MissingData`, `StaleDataBanner` y,
debajo, `EmptyState`, `ErrorState` y `OfflineBanner`). Las genéricas son de shadcn,
adaptadas a este documento, en `components/ui/`: `Button` (con `pending` mientras guarda, y con `destructive`, en
`danger`, solo para lo que no se deshace; hoy nada lo usa: borrar se deshace), `Badge` (las etiquetas), `Skeleton`,
`Collapsible`, `Input`, `Label`, `NativeSelect` (una lista del sistema con el aspecto de
`Input`), `Segmented` (una de pocas opciones a la vista, como Gasto o Ingreso), `Switch`
(un sí o no que se aplica al momento, como «Vibrar al guardar») y `Sheet`
(una hoja que sube desde abajo). Los de cada pantalla viven con ella en `features/` (`CurrencyCard` y
`AccountRow` en `balances/`, `EnvelopeSplit` en `accounts/`, `EnvelopeRow` en
`envelopes/`, `BudgetTotals`, `IncomeRow`, `PlanRow` y `BudgetCheckList` en `budget/`,
`DebtTotals`, `DebtGroupList`, `DebtRow`, `DebtForm` y `DebtActions` en `debts/`, y
`OperationForm`, `MoveForm`, `EnvelopePicker`, `DayField`, `CoverLink`, `AccountPicker` y
`OperationActions` en `operations/`, `ServicesView`, `ServiceForm` y `ServiceActions` en `services/`, `ReceiveForm` en `receipts/`, `PlanForm` en `plan/`, `EnvelopeForm`, `AccountForm` y `RetireActions` en `catalog/`, `CaptureReader` en `capture/` y `ClosedMonthNotice` en `months/`) y los del libro, que comparten
cuentas y sobres, en `features/ledger/` (`LedgerList`, `MonthPicker`, `OperationSheet`,
`RecentOperations`, `OperationRow` y `OperationDetail`), y «Para revisar», en `features/home/`
(`AttentionList`). Todos entran en la galería al construirse, con datos inventados.

La flecha de `ScreenHeader` vuelve a la pantalla anterior, como el atrás de Android; si
se entró directo por la dirección, va a la pantalla de arriba.

| Componente | Qué es |
|---|---|
| **Money** | Pinta un importe: movimiento con signo (lo que entra, en `money-in`), saldo o descubierto |
| **StatusBadge** | Los ✅ y ⏳ del Excel en una pastilla que además lo dice con palabras: «✅ Cobrado», «⏳ Pendiente». Lo hecho, en `brand` sobre `brand-soft`; lo pendiente, en `ink-muted` sobre `surface-sunken` |
| **CurrencyCard** | Una moneda en el inicio: su marca redonda con el símbolo en su color (`ves` o `usd`) y su nombre; lo del hogar (sin «Otro») en grande; debajo, el total con «Otro» si lo hay y cuántas cuentas. Toda la tarjeta se pulsa y se hunde un poco. En Inicio, si este mes quedan servicios o cuotas por pagar en esa moneda, una línea más en `caption`: «Por pagar este mes: $X» (M20). Se dice aparte y no se resta: el total sigue siendo lo que hay |
| **AccountRow** | Una cuenta en la lista de su moneda, con su parte de «Otro» si la tiene. Las cuentas en cero siguen, en `ink-muted`. Puede llevar una acción a su derecha, fuera del enlace, como «Cubrir» |
| **EnvelopeChip** | El sobre de un movimiento: su emoji y su nombre. «Otro», sin emoji, en `third-party` y dentro de un borde punteado |
| **EnvelopeSplit** | Los sobres de una cuenta, con los descubiertos marcados; suman el saldo de la cuenta |
| **EnvelopeRow** | Un sobre en la lista de sobres: lo que tiene en cada moneda, una debajo de la otra y sin sumarlas. Los sobres en cero van aparte, plegados |
| **LedgerList** | El libro del mes, por días y con lo más nuevo arriba: concepto, el sobre (en una cuenta) o la cuenta (en un sobre), importe y restante, cada uno en su moneda. Marca las comisiones (`R16`) y las fechas aproximadas (`R15`). Al tocar una fila, su operación se abre en un `OperationSheet`. Lo registrado en la app dice quién: «por Ana», con el «por» porque hay sobres con nombre de persona |
| **Sheet** | En la tablet o el PC, un panel a la derecha, a toda altura y de 26 rem, que entra por la derecha y no se arrastra. En el teléfono, una hoja que sube desde abajo sobre un velo `scrim`, en `surface-raised` y con las esquinas de arriba en `radius-lg`, hasta el 90 % del alto. Siempre con título, y encima, si hace falta, qué es en `label`. Se cierra con la X, tocando fuera, con el atrás de Android (`CloseWatcher`) o arrastrándola desde el asa o la cabecera: sigue al dedo y el velo se aclara a la par; se cierra si baja una cuarta parte o se lanza, y si no, vuelve. Hacia arriba se resiste. Sube con `ease-drawer`. Ningún campo se enfoca solo, y con la hoja abierta estirar no recarga. Es para mirar algo y actuar sobre ello; un formulario va a pantalla completa |
| **OperationSheet** | Un movimiento entero, desde cualquier lista: qué es y el día, el concepto como título, la cifra en `display-amount` (en un gasto o un ingreso, el total con su signo; en algo que se mueve sin cambiar el total, cuánto pasó, sin signo), sus asientos con cuenta y sobre (en un cobro, también su valor en $, `R9`) y quién lo registró y cuándo. Uno de la app lleva «Corregir» y «Borrar»: borrar no pregunta, cierra la hoja y deja «Deshacer» en el aviso. Uno importado dice que, hasta el corte, se corrige en el Excel |
| **Toaster** | El aviso de abajo, después de guardar: qué pasó, debajo lo que cambió por ello («🍔 Comida queda en Bs X») y, si se puede, «Deshacer» en `brand`. En `surface-raised` con `shadow-overlay`, justo encima de la barra (en un formulario, pegado al borde). Uno a la vez: el nuevo reemplaza al anterior. Con «Deshacer» dura 10 s, y si no, 5; tocarlo detiene la cuenta, y la X lo cierra. Deshacer deja el aviso «Deshecho», o dice por qué no se pudo. Entra subiendo en 200 ms y sale bajando en 150 |
| **AttentionList** | «Para revisar» en Inicio, sin tono de alarma: los sobres en descubierto (cada uno con su cuenta, su saldo en `overdrawn` y «Descubierto»; lleva al sobre, y al lado, «Cubrir») y lo que deben que venció o vence en 7 días o menos («Por pagar · en 3 días»; vencida, en `danger`; lleva a Deudas). Los servicios del mes (M18): la celda donde se pagan que no alcanza para los suyos («Falta para A, B · Ocio en Billetera · se cobra el 22», con lo que falta y «Cubrir»), o, si todo lo pone otra persona, «Pídele a X lo de A»; y los que se cobran en 3 días, hoy o ya vencieron («Servicio · Se cobra en 2 días»), que llevan a Servicios. Hasta cinco de cada, y «Y N más». Al final, una sola línea con los ingresos del mes por cobrar y lo que suman en $, que lleva a Presupuesto; desde el día 25, «Diciembre 2026 sin preparar» con «Preparar» en `brand`, que abre Planear; y cada mes cerrado que se abrió a propósito («Septiembre 2026 está abierto · Se cierra solo al terminar el día»), con «Cerrar» (`outline`); y, desde el corte, «Toca copiar la base» cuando la última copia tiene un mes o no hay ninguna. Sin nada que revisar, no se ve |
| **CoverLink** | «Cubrir», un botón `outline` junto a un sobre en descubierto (en «Para revisar» y en la pantalla del sobre): abre Mover con el destino puesto y lo que le falta para llegar a cero, en la misma cuenta. Solo queda elegir de qué sobre sale |
| **AccountPicker** | La cuenta de Registrar, Mover y Cobrar (M19): una fila con la elegida y su saldo en `ink-muted` (o «Elige la cuenta») y un `chevron-down`, que abre una `Sheet` («¿De qué cuenta sale?», «¿A qué cuenta llega?»): «Las de siempre», las tres más usadas en dos meses, si hay cinco cuentas o más; debajo, las demás por moneda; cada una con su saldo y ✓ la elegida. Por dentro es un `<select>` oculto registrado en el formulario, así que sus `onChange` siguen igual |
| **RecentOperations** | «Últimos registrados» en Inicio: las cinco últimas operaciones registradas en la app, por cuándo se registraron, en `OperationRow`, con «Ver todos» que abre Movimientos. Al tocar una se abre su `OperationSheet` |
| **OperationRow** | Una operación en una lista (Inicio, Movimientos): delante, un círculo con el emoji de su sobre (flechas si se mueve sin gastarse, capas si son varios sobres, «Otro» con su borde punteado); su concepto, su sobre (o cuántos) y su cuenta; a la derecha, el importe y debajo el día (si la lista no va ya por días) y «por Ana». Un traspaso, que no cambia el total, dice cuánto pasó, sin signo |
| **MonthPicker** | El mes del libro, con el saldo al empezar (`R7`) y al cerrar: una línea por moneda. En el presupuesto va sin saldos, y sus flechas se apagan donde no hay más meses |
| **BudgetTotals** | Las filas «Total» de un bloque del presupuesto, en $ y una al lado de la otra: se espera, cobrado y falta (en los ingresos, lo que llegó y lo que le falta a cada uno, también a los que van a medias). En los ingresos, debajo, una `ProgressBar` de lo cobrado frente a lo esperado |
| **ProgressBar** | Cuánto va de algo que tiene referencia: una barra fina en `brand` sobre `surface-sunken`, que no pasa de llena. Solo donde hay con qué comparar (lo entregado del plan, lo cobrado de lo esperado), y siempre con la cifra al lado; para el lector de pantalla dice «$ X de $ Y». Nada de tartas |
| **IncomeRow** | Un ingreso esperado: su emoji, lo esperado en $ y su `StatusBadge`, «Cobrado» o «Pendiente». Cada cobro dice cuándo, en qué cuenta y, en Bs, a qué tasa (`R8`), uno debajo de otro si llegó en partes; al tocarlo se despliega el reparto de cada uno. Uno pendiente lleva al lado «Cobrar», un botón `outline` como «Cubrir», que abre Cobrar. Uno a medias (M16) lleva debajo, en su propia línea, «Llegaron $X · faltan $Y» y «Cobrar», para la parte que falta; uno que pasó de lo esperado lo dice («$X más de lo esperado») |
| **PlanRow** | Un sobre en el plan del mes: lo planeado en $, lo que le llegó en Bs (`R10`) y su `StatusBadge`: «Entregado» o «Pendiente» (`R18`); debajo, la fuente de fondos y la acción. Debajo, una `ProgressBar` de lo que le llegó frente a lo planeado (llena si está entregado) y, a medias, «Le llegaron $ X» y «Faltan $ Y». Con dos fuentes o más, bajo la fuente, cuánto pone cada una («Tarjeta $ 70,00 · Bono $ 50,00», `R22`), cada una sin partirse, o «No se puede deducir cuánto pone cada fuente». Lleva al sobre. Los de $0 van aparte, plegados |
| **DebtTotals** | Lo pendiente: lo que deben y lo que les deben, cada moneda por su lado y sin las pagadas |
| **DebtGroupList** | Lo que deben en un mes de vencimiento (o sin fecha): su nombre y lo que suma arriba, y sus cuotas |
| **DebtRow** | Una deuda: concepto, fecha y cuánto falta («en 26 días»; una vencida, «venció hace 2 días» en `danger`) e importe en su moneda. Una pagada lleva su pastilla «✅ Pagada», va en `ink-muted` y, si se pagó en otra moneda, dice cuánto y a qué tasa («Bs 200,00 · tasa 4,00»). En Deudas, al tocarla se despliegan sus acciones. Una cuota de una compra dice su lugar al final de la fecha («· 2 de 6»; sin fecha, «Cuota 2 de 6»). Una pagada en partes, sin terminar, dice «Pagado $X · falta $Y» |
| **DebtActions** | «Pagar», lo principal en lo que se debe: abre el gasto de la deuda (`OperationForm` con la deuda arriba, en lugar de Gasto, Ingreso y Mover; «Lo que se pagó» y la tasa que resulta, y «Pagar deuda» pegado abajo), que la deja pagada en el mismo paso. «Marcar pagada» (o «No está pagada»), para lo pagado sin gasto. Una pagada con un gasto ofrece «Deshacer el pago», con lo que hace debajo («Borra el gasto y la deuda vuelve a pendiente») y «Deshacer» en el aviso, y «Corregir el pago», que abre el gasto. «Corregir» y «Borrar», que no pregunta: deja «Deshacer» en el aviso. Lo que les deben, ya cobrado, ofrece «Registrar el cobro». En una cuota, arriba, lo que queda de la compra entera: «De esta compra quedan 5 cuotas: $X» en `ink-muted`. Con partes pagadas, «Pagar» pasa a «Pagar el resto», y el gasto abre con lo que falta y «Ya se pagó $X: falta $Y». En su moneda, pagar menos de lo que falta es una parte; en otra, «De la deuda, cubre» (vacío, lo que falta) dice cuánto, y la tasa sale de eso. Debajo, «Es una parte: faltarán $Z», y el botón dice «Pagar la parte» |
| **DebtForm** | Agregar o corregir una deuda: quién debe, concepto, moneda, monto y fecha límite. Al agregar, «Agregar en cuotas»: cuántas y cada cuánto, con la lista de las cuotas y sus fechas |
| **ServicesView** | La vista Servicios de Deudas (M18), que se elige arriba con `Segmented` («Deudas · Servicios»; la cabecera cambia «Agregar» según la vista): lo que se va en servicios al mes y al año, por moneda; los cobros del mes, por día; «Más adelante», los que se cobran en otro mes (los anuales, o los que empiezan después), con cuándo; y «Dados de baja», plegados |
| **ServiceRow** | Un cobro del mes: el nombre, en qué está («Se cobra el 22», «Se cobra en 2 días», «Se cobra hoy» o, vencido, «Se cobraba el 3: hace 6 días» en `danger`), dónde se paga y quién pone el dinero si no es del hogar; a la derecha, el precio y, si se pagó en otra moneda, lo pagado debajo. Pagado, con su pastilla y en `ink-muted`. Al tocarlo se despliegan sus acciones, como una deuda |
| **ServiceActions** | Lo que se hace con un cobro del mes, como `DebtActions`: «Pagar» abre su gasto (`OperationForm` con el servicio y el mes arriba, «Pagar servicio»), con la cuenta y el sobre de la última vez y el precio propuesto si la cuenta es de su moneda; en otra, se escribe lo que fue, con «La última vez: Bs X» de guía y la tasa que resulta. «Ya está pagado», para lo pagado por otro medio (y «Desmarcar»). Uno pagado con un gasto ofrece «Deshacer el pago». Y «Corregir el servicio» |
| **ServiceForm** | Agregar o corregir un servicio: nombre, moneda y precio, cada mes o cada año, el día del cobro (del 1 al 31) y el mes del primero, que al agregar sigue al día mientras no se elija (este mes si no ha pasado); de dónde se paga, opcional, y quién lo pone. Al corregir, antes de «Guardar», darlo de baja desde hoy o reactivarlo, y borrarlo si nunca se pagó |
| **OperationForm** | Registrar: Gasto o Ingreso; al registrar, «Leer una captura» (`scan-text`, M15), que abre la galería y rellena el monto, la cuenta, la fecha y el concepto de la captura del pago, sin guardar (la cuenta, la que se reconoce por lo que guarda cada una; si ninguna, la de siempre; sin fecha, la de hoy). De la foto de una factura, el total y «Factura», y la cuenta sin elegir, con «Es una factura: elige la cuenta con la que se pagó»: la captura en pequeño (tocarla la amplía), «Preparando el lector…» (la primera vez se baja) y «Leyendo la captura…», con «Dejar de leer» por si se alarga, y «Leída en 0,7 s» con lo que se rellenó y lo que no se encontró, y «Leer otra». Una captura compartida con Churupitos desde el banco, WhatsApp o la galería abre Registrar ya leyéndola, sin el teclado; el monto, protagonista en `display-amount` y ya con el teclado abierto; la cuenta (la de la pantalla de la que se viene o, si no, la última que usó esa persona en ese teléfono); el sobre (`EnvelopePicker`) y, debajo, cómo queda en una línea («🍔 Comida queda en Bs X»), con «Descubierto» si pasa de cero, que se guarda igual (`R6`); el concepto, que con dos letras propone hasta cuatro de los últimos seis meses del mismo tipo, cada uno con su sobre (tocar uno pone los dos); la fecha (`DayField`), y «Agregar comisión» plegada como enlace; en un gasto, a su lado, «Es una comisión», para las del banco que no acompañan a ningún gasto: el concepto se rellena, el botón dice «Guardar comisión» y queda «Este gasto es una comisión», con «Quitar». Al corregir, lo que el formulario no enseña se conserva: el concepto de cada línea y las comisiones de más, que avisa («Además lleva otra comisión, que se conserva tal cual»). «Repartir entre varios sobres» da a cada sobre su parte del monto de arriba, con «Resto aquí» en cada uno y «Falta por repartir» debajo: hasta que no falte nada, no se guarda. «Guardar gasto · Bs X» va pegado abajo, también encima del teclado. Sin red, se apaga y lo dice. La comisión de un pago en una cuenta en Bs se propone al agregarla (M19): el 0,3 % con un mínimo de Bs 14, que sigue al monto hasta que se escribe otra, con esa regla dicha debajo en `ink-muted`; la de un gasto que se corrige no se toca. «Es una comisión» propone «Las habituales» de la cuenta (las que más se repiten, hasta tres), cada una un botón `outline` con su concepto y su monto de la última vez, que los rellena; mientras el concepto sea el que puso la app, no salen sugerencias de concepto. Si el concepto de un gasto nuevo es el de un servicio por pagar ese mes (el de su último pago, o todas las palabras de su nombre), debajo del concepto sale «Es el pago de X · El de enero: queda pagado en Servicios» con un `Switch` encendido: al guardar, ese mes queda pagado con el gasto («Servicio pagado»); apagado, se guarda sin enlace |
| **MoveForm** | Mover (M8), la tercera opción de Registrar: el monto y, debajo, en cuanto se elige de qué sobre sale y si tiene algo, «Todo: Bs X», que pone en el monto lo que tiene ese sobre en esa cuenta (no al corregir); «Sale de» y «Llega a», cada uno con su cuenta y su `EnvelopePicker`, y la cuenta de destino igual a la de origen hasta que se cambia. Debajo de la cuenta de destino, qué va a ser: «Entre sobres de la misma cuenta», «Traspaso entre cuentas» o «Cambio de divisa»; en un cambio, «Llega» con su monto y la tasa que resulta. Cómo quedan los dos sobres, con su cuenta si son dos; concepto (sin escribirlo, uno como el del Excel: «De Comida a Ahorro»), fecha y comisión plegada. «Guardar movimiento», «Guardar traspaso» o «Guardar cambio», pegado abajo. Al pasar de Gasto a Mover o al revés se lleva el monto, la cuenta, la fecha y el concepto |
| **ReceiveForm** | Cobrar (M9): arriba, el ingreso (emoji, nombre, mes y lo esperado con su «⏳ Esperado»; si ya tiene otra parte, «Llegaron $X · faltan $Y»); la cuenta donde llegó; «Llegó», protagonista; en bolívares, «Dólares que se reconocen», con lo que falta puesto, y la tasa que resulta. Si con este cobro pasa de lo esperado, debajo, en `overdrawn` con `triangle-alert`: «$X más de lo esperado: se guarda igual. Si es un aumento, súbelo también en el plan». El «Reparto en dólares», propuesto desde el plan: cada línea con su sobre, sus dólares, lo que le faltaba según el plan y sus Bs a la tasa (la última se queda con el redondeo, `R9`); «Resto aquí», «Agregar otro sobre» y «Falta por repartir». Debajo, cómo quedan los sobres; fecha, concepto (el nombre del ingreso, o «Bono, parte 2» en una parte que no es la primera) y comisión plegada. «Guardar cobro · Bs X» pegado abajo |
| **PlanForm** | Planear un mes (M10), como la hoja PRESUPUESTO: los ingresos esperados, cada uno con su nombre, su $ y «✅ Cobrado» o la X para quitarlo, y «Agregar ingreso»; el plan en el orden del presupuesto, cada sobre con su $ a la vista y, plegadas debajo, su fuente y su acción («Bono · Cambiar a USDT»). Al desplegarlas, los ingresos del mes como botones que se eligen y se sueltan, que añaden o quitan su nombre sin tocar el resto del texto, y las acciones ya usadas, en el orden en que estaban al abrir: no saltan al elegir una. Lo que la fuente dice y no es ningún ingreso del mes sale bajo el sobre, plegado o no, en `overdrawn` y con su triángulo (««Tarjeta» no es ningún ingreso de noviembre»), sin impedir guardar; y al cambiarle el nombre a un ingreso, el nuevo pasa a las fuentes que lo nombraban. Con dos fuentes o más, bajo sus botones, cuánto pondría cada una con el plan como va (`R22`). «Agregar un sobre al plan». Pegado abajo, el cuadre («Se espera», «Planeado», «Falta por planear» en `danger`, o «Cuadra») y «Guardar». Debajo de un sobre con servicios ese mes (M18), «Sus servicios: $X (A, B)» en `ink-muted`: una guía, no una falta, porque el sobre puede tener dinero de antes |
| **PrepareMonth** | Al final del último mes con presupuesto, el siguiente: su nombre, que todavía no tiene presupuesto y que se prepara copiando ese, y «Preparar diciembre», que abre Planear. En un mes sin presupuesto que es el que toca, el mismo botón. Arriba, en cualquier mes con presupuesto, «Editar» (un botón `outline` con su lápiz, como «Agregar» en Deudas) |
| **AppearanceSettings** | «Apariencia» en Ajustes (M17): el tema con `Segmented` (Del teléfono · Claro · Oscuro) y las cuatro paletas en tarjetas de dos en dos, cada una con su vista previa (su fondo, una tarjeta con texto y el ＋ de su color de acción) en el tema que se ve; la elegida, con un anillo `brand` y ✓. Cambia al momento |
| **ExportMonth** | «Tus datos» en Ajustes (M19): el mes (un campo de mes, el actual de partida) y «Descargar» (`outline`, con `pending`), que baja un CSV con una fila por asiento del mes, en el orden del libro: fecha, tipo, concepto, cuenta, moneda, sobre, monto con signo, si es comisión y quién lo registró. Con punto y coma, coma decimal y la marca de UTF-8, para que una hoja de cálculo en español lo abra a la primera. El aviso dice cuántos movimientos bajó |
| **Estadísticas** | Una pantalla (M20), que se abre desde Inicio (una fila con `chart-column` en `brand-soft`: «Estadísticas de diciembre») y desde la barra lateral en el PC. Arriba, `MonthPicker`. Cada pregunta es un título `heading` y una tarjeta con la respuesta en una frase («En diciembre se gastó Bs X y $Y. Lo que más, Hogar.») y, si ayuda, `BarList`: en qué se fue el dinero (sin «Otro», que se dice aparte), qué sobre prestó más (los que dieron y los que recibieron), las comisiones por cuenta, los servicios del mes y las tasas de los cobros y de las compras de dólares, en dos `dt/dd` en `surface-sunken`, con lo que costó la diferencia. Para comparar, los Bs se pasan a dólares a la tasa de los cobros del mes, y se dice que es aproximado |
| **BarList** | Una lista con barras: cada fila, su nombre, su cifra en texto (`text-amount`, en `ink`) y debajo una barra de 6 px de alto en `brand` sobre `surface-sunken`, del largo de su parte frente a la mayor. Es una tabla que se ve de un vistazo: un solo color y sin leyenda. Las primeras seis y «Ver todas (N)» |
| **YearTrend** | En Estadísticas (M20), cómo va un sobre en el año: el sobre en una lista del sistema (de partida, el que más gastó el mes), una frase con el promedio y el mes que más, y doce columnas de un solo color, en `brand/40` y la elegida en `brand`, con 2 px entre ellas y la punta redondeada a 4 px, sobre las iniciales de los meses en `label`. Tocar una columna dice lo de ese mes arriba (`aria-live`); «Ver los meses» lo da en `BarList`. Cada mes, los Bs a la tasa de sus cobros, y se dice que es aproximado |
| **GoalSection** | «Meta de ahorro» en la pantalla de un sobre (no en «Otro»), antes del libro (M20): sin meta, «Ponerle una meta» (`outline`), que abre en línea la moneda (`Segmented`), cuánto y, si tiene fecha, el mes. Con meta, una tarjeta: «Lleva $X de $Y para junio 2027», `ProgressBar` y debajo lo que falta y cuánto toca al mes, contando este (o «¡Meta cumplida!», o que ya pasó la fecha); «Cambiar» y «Quitar», con «Deshacer». Lleva lo que tiene el sobre en la moneda de la meta. En Estadísticas, «¿Cómo van las metas?» enseña todas igual |
| **DemoNotice** | Solo en la demo (M22): arriba de cada pantalla, en `bg-brand-soft`, «Demo. Los datos son inventados y se rehacen cada noche: toca lo que quieras.» |
| **DemoSignIn** | El login de la demo (M22): un solo botón, «Entrar a la demo», con la cuenta pública, y debajo «Con datos inventados: nada de lo que veas es de nadie.» El login de verdad, si conoce la dirección de la demo, la enlaza: «¿Solo quieres verla? Ver la demo» |
| **Tour** | El recorrido guiado sobre Inicio (M22): un velo (`--scrim`) con un hueco redondeado alrededor de una pieza (los saldos, Estadísticas, «Para revisar», Registrar, Presupuesto, Deudas) y una burbuja con «2 de 6», qué es y «Saltar» / «Siguiente» («Listo» en el último). La burbuja va donde haya sitio, encima o debajo, o abajo del todo si la pieza es alta; el hueco se desliza de una a otra (sin movimiento reducido, salta). Se salta lo que no está a la vista. Sale sola la primera vez en la demo; en cualquiera, desde Ajustes, «Ver el recorrido». Escape lo cierra |
| **Sobres y cuentas** | En Ajustes (M11): los sobres en el orden del presupuesto y las cuentas por moneda, cada uno lleva a su formulario; «Agregar sobre» y «Agregar cuenta» (`outline`, con su ＋) junto a cada título. Los archivados, plegados al final de cada lista («Archivados · 4»), en `ink-muted` |
| **EnvelopeForm** y **AccountForm** | Un sobre: nombre y emoji (un campo corto, centrado); «Otro», sin emoji. Una cuenta: nombre y, al crearla, la moneda con `Segmented`; después, una línea que dice que no cambia. «En sus capturas» (M15): lo que trae la captura de un pago desde esa cuenta, separado por comas, con lo que es debajo. «Guardar» pegado abajo, como en los demás formularios |
| **RetireActions** | Debajo del formulario, qué hacer si ya no se usa (`R20`): «Borrar» si no tiene nada; si no, «Archivar», con lo que eso significa, y desactivado con el porqué cuando todavía no se puede («Tiene $ 20,00 en Billetera B: muévelo a otro sobre antes de archivarlo»). Archivado, «En el archivo» y «Reactivar». Todo con «Deshacer» en el aviso |
| **ClosedMonthNotice** | En un mes cerrado (`R21`), en lugar de Corregir y Borrar en la hoja de un movimiento, de «Guardar» en Registrar, Mover y Cobrar, de «Editar» y «Cobrar» en Presupuesto y de Planear: «Octubre está cerrado: se abre para corregirlo», sobre `surface-sunken`, y «Abrir octubre» (`outline`). Al abrir, el aviso «Octubre abierto hasta el fin del día» lleva «Cerrar» |
| **AmountInput** | Un monto escrito como en un cajero, con el teclado numérico del sistema: cada cifra entra por la derecha («0,01 → 0,12 → 1,23») y borrar saca la última; la coma no se escribe nunca y los miles se ponen solos. Pegar un monto lo reemplaza entero. En Registrar va grande (`hero`): sin caja, subrayado, y con el foco el subrayado pasa a `brand` |
| **EnvelopePicker** | El sobre en botones de dos en dos, cada uno con su emoji, su nombre (cortado con «…» si no cabe) y lo que tiene en la cuenta, en `overdrawn` si es negativo. Arriba, los seis más usados en esa cuenta en los últimos 60 días, fijados al abrir para que no salten; «Más sobres (N)» enseña los demás en el orden del presupuesto, con «Otro» al final y su borde punteado. Ninguno viene elegido; el elegido va en `brand-soft` con borde `brand` |
| **DayField** | La fecha en tres botones, «Hoy · Ayer · Otro día»; «Otro día» abre el calendario del teléfono. El botón marcado sigue al día que hay, también si lo pone una captura |
| **AmountInput** | Un monto con el símbolo de su moneda delante y el teclado numérico; se lee en céntimos con enteros |
| **BudgetCheckList** | El cuadre del mes (`R12`): ✅ si cuadra o, en `overdrawn` con su icono, por cuánto no. Avisa; nunca impide |
| **ScreenHeader** | Su título es también el de la pestaña y el de las apps recientes («Sobres · Churupitos»; sin cabecera, «Churupitos»). Atrás, el título y el saldo de lo que se mira, y a la derecha la acción de la pantalla si la tiene («Agregar» en Deudas, en `outline`). La primera pantalla de una sección va sin flecha; Ajustes, que no tiene pestaña, la lleva |
| **TabBar** | La barra de secciones, abajo y en `surface-raised`: Inicio · Sobres · ＋ Registrar · Presupuesto · Deudas, las cinco del mismo ancho. El ＋ del centro, en un círculo `accent` con `shadow-overlay` que se hunde al tocarlo, no es una sección: abre Registrar con la cuenta o el sobre de la pantalla en la que se está. La sección activa va en `brand`, con una píldora `brand-soft` detrás del icono, como en Android; las demás, en `ink-muted`. Ajustes no tiene pestaña: se abre con el engranaje junto al saludo de Inicio. Cada pantalla deja abajo su hueco (`--tab-bar-height`). En la tablet o el PC es una barra lateral: el nombre de la app arriba, «Registrar» ancho en `accent`, las secciones en filas con la píldora en la fila entera, y Ajustes al pie (el engranaje de Inicio se esconde); en un formulario se queda |
| **States** | Cargando, vacío, error y sin conexión (abajo) |

## Estados

- **Cargando:** el esqueleto de lo que va a venir, en `surface-sunken`. Sin ruedas que giran
  en lugar del contenido (la única que gira es la de «Guardar»). Lo que llega en su lugar se
  aclara (`animate-reveal`); lo que ya estaba guardado aparece sin más.
- **Vacío:** qué falta: «Sin movimientos en septiembre».
- **No existe** (una dirección que no lleva a ninguna pantalla, M17): el sobre con
  interrogación en un círculo `brand-soft`, «Error 404», «Esta pantalla no existe» con su
  porqué en una frase, «Ir al inicio» y, si hay de dónde venir, «Volver atrás». Sin barra.
- **Error:** qué pasó y qué hacer: «No se pudieron cargar los saldos.» y «Reintentar».
- **Sin conexión:** lo último guardado, con el aviso «Sin conexión · datos de las 8:15»
  (si no es de hoy, con el día). Al volver la red se recarga sola, y también al estirar
  hacia abajo.
- **Sin actualizar:** hay red pero la base no respondió. Lo último guardado, con el
  aviso «No se pudo actualizar · datos de las 8:15».

## Voz y textos

- De tú, en español y en frases cortas. Mayúscula solo al principio.
- Las palabras del Excel: cuenta, sobre, «Otro», cobro, descubierto, restante. Nunca
  «categoría», «billetera virtual» ni «balance».
- Sin exclamaciones ni urgencia. Los errores dicen qué pasó y qué hacer, sin disculpas.
- Los emoji son de los sobres y de los ingresos, como en el Excel, y ✅/⏳ dicen lo
  cobrado o entregado y lo pendiente, también como en el Excel. Nunca de adorno en
  títulos, botones ni avisos.
- «Otro» va entre comillas latinas dentro de una frase.
- Un aviso dice qué pasó, corto y en pasado («Gasto guardado», «Deuda borrada»), y lo que
  se acaba de guardar o borrar se arregla con su «Deshacer», no preguntando antes. Solo
  preguntaría algo que borre varias cosas a la vez.

## Iconos

Lucide (`lucide-react`), con trazo de 2 px, en 20 o 24 px y del color del texto que
acompañan: flecha atrás, chevrones del mes, `wifi-off`, `refresh-cw`, los de la barra
(`house`, `mail`, `plus`, `chart-pie` y `hand-coins`), el engranaje de Ajustes
(`settings`), la `x` que cierra una hoja o un aviso y `scan-text` en «Leer una
captura». Un aviso del cuadre lleva `triangle-alert` en `overdrawn`. El logotipo es el
icono de la app (`apps/web/public/favicon.svg`): un sobre sobre `brand` con la moneda en
`coin`. Es provisional desde M0.

## Accesibilidad

- Cada texto da al menos **4,5:1** sobre los fondos en los que se usa, en los dos temas y
  en las cuatro paletas; los bordes de control y el foco, **3:1**. Lo comprueba una prueba.
- Lo que entra y lo que sale no se distinguen solo por el color: el signo lo dice. Las
  monedas, tampoco: su símbolo. Ni «Otro»: va sin emoji y con borde punteado.
- Todo lo que se toca mide al menos `tap`, y el foco de teclado siempre se ve.
- Al salir de la app se suelta el campo elegido: al volver, lo escrito sigue ahí y el
  teclado no se abre solo; se abre al tocar el campo.
- Las animaciones se apagan con `prefers-reduced-motion`.
