# Guías de movimiento

Cinco skills de Emil Kowalski para Claude Code, tomadas de
[emilkowalski/skills](https://github.com/emilkowalski/skills) (commit `3ee2f06`, 2026-12-27)
sin cambios. Licencia MIT: `LICENSE-emil-kowalski`.

| Skill | Para qué |
|---|---|
| `emil-design-eng` | Decidir si algo se anima y, si sí, con qué curva, duración y salida |
| `improve-animations` | Revisar, quitar o arreglar el movimiento que ya hay |
| `choreograph` | Varias cosas que se mueven a la vez: orden, solape y escalonado |
| `gestures` | Arrastrar, deslizar y cerrar hojas con el dedo |
| `mobile-native` | Lo que hace que una web se sienta instalada en el teléfono |

Entraron con M17 (`docs/modulos/M17-pulido-visual-y-escritorio.md`). Las curvas y
duraciones que usan viven como tokens en `apps/web/src/styles.css`, y lo que decida el
proyecto manda sobre ellas: `docs/DESIGN_SYSTEM.md`.

Se descartaron impeccable (un hook que corre sin permiso, descargas y telemetría),
taste-skill (para webs de marketing), unslop (su licencia obliga a citar en cada uso),
Playwright MCP y Figma MCP.
