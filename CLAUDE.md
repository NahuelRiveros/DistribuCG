# DistribuCG

Guía para Claude Code. Las instrucciones explícitas del usuario tienen prioridad; no volver a pedir una
autorización ya otorgada. El detalle está en `frontend/CLAUDE.md`, `servidor/CLAUDE.md` y los `CLAUDE.md` del
rubro (se leen al trabajar en esa carpeta).

## Proyecto

Distribuidora con catálogo, presentaciones, carrito invitado y de cuenta, notas de pedido, cobros manuales e
importación de productos. Es solo distribuidora: el bootstrap borra en cada arranque las tablas de los rubros
retirados (`servidor/src/proyecto/tablas_retiradas.js`); no volver a agregar código de esos rubros.

**Core, proyecto y rubro** (`docs/specs/cambios/2026-11-separar-core.md`):
- Core reutilizable: `core/`, `frontend/src/core/`, `servidor/src/core/`. Nunca importa un rubro (COR-01) y lee
  lo del cliente solo de `proyecto/`.
- Este cliente: `proyecto/`, `frontend/src/proyecto/`, `servidor/src/proyecto/`.
- Negocio: `rubros/eccomerce_distribuidora/` (config compartida), `frontend/src/modules/eccomerce_distribuidora/`
  y `servidor/src/modulos/eccomerce_distribuidora/`.
- El core se comparte con https://github.com/NahuelRiveros/CoreSistem.git: `node scripts/core_subir.mjs` y
  `core_traer.mjs` (`--subir`/`--traer` para hacerlo; solo lo de `core_lista.txt` ya commiteado). Si se agrega a
  `proyecto/` un archivo que el core lee, sumar su versión genérica a `plantilla_proyecto/`.
- Las carpetas `_scaffold/` son moldes; la app no las usa. No existen `servidor/src/nucleo/`, `models_v2/` ni
  `frontend/src/components/ui/`.

## Fuentes de verdad

- `proyecto/gate_config.js`: módulos activos (solo `eccomerce_distribuidora`). Decide qué tablas crea el
  bootstrap; no cambiarlo como un ajuste visual.
- `proyecto/client_config.js`: cliente, acceso público, políticas de tienda y carrito (`tienda`), transferencia y
  datos fiscales de quien factura (`emisorFiscal`).
- `proyecto/deployment_config.js`: nombre, URLs públicas y carpeta de Cloudinary.
- Reglas del negocio: `servidor/src/modulos/eccomerce_distribuidora/CLAUDE.md` y `docs/distribuidora-pedidos.md`;
  leerlos antes de un cambio de negocio.
- `docs/specs/` (SDD): reglas con código (`USU-03`…) y su test. Antes de programar un cambio se escribe y aprueba
  su spec de cambio (`docs/specs/README.md`).
- Si un comentario y el código difieren, comprobar rutas, servicios y tests antes de concluir.

## Stack y comandos (desde la raíz)

JavaScript ESM y JSX, sin TypeScript. Frontend: React 19, Vite, Tailwind 4, React Router, TanStack Query, axios,
React Hook Form y Zod. Servidor: Express 5, Sequelize 6, PostgreSQL y Zod (`validar` del core). No hay
package.json raíz: `npm --prefix frontend ci` y `npm --prefix servidor ci`.

- Empezar con `node scripts/mapa.mjs` y la spec del área; buscar con Grep antes de abrir archivos
  (`docs/specs/core/trabajo_con_claude.md`).
- Verificar con `node scripts/verificar.mjs` (tests del servidor, lint y build): `--solo <servidor|frontend|lint|build>`
  mientras se trabaja, `--rapido` sin build, `--completo` con integración y Playwright, `--detalle` para ver la
  falla entera.
- Tests sueltos: `servidor/CLAUDE.md` y `frontend/CLAUDE.md`. No hay Vitest, MSW ni Supertest: no anunciar
  suites que no existen.
- GitHub Actions corre todo en cada push; `.githooks/pre-commit` corre `--rapido` (se activa con
  `git config core.hooksPath .githooks`).

## Base de datos

- Proteger los datos de negocio: nada de migraciones, DDL, seeds, escrituras de prueba, mantenimiento ni
  sincronizaciones contra la base real como verificación.
- Arrancar `server.js` ejecuta bootstrap y seed (puede hacer `sync({ alter: true })`): no es de solo lectura.
  Verificar antes un destino de desarrollo aislado.
- Un cambio de esquema o modelos requiere una petición que lo incluya o una decisión explícita.

## Forma de trabajar

- Explicar en español simple el objetivo y, antes de tocar más de cinco archivos, el plan.
- Revisar `git status`, las instrucciones aplicables y las implementaciones cercanas; respetar los cambios del
  usuario, la rama actual y los worktrees.
- Reutilizar antes de crear: fichas del core (`docs/specs/core/componentes.md`, `servidor.md`, `estilos.md`),
  hooks, servicios y configuración.
- Seguir autónomamente con lo autorizado; preguntar solo decisiones de negocio que el código o la documentación
  no resuelven.
- Cambios enfocados, sin refactors ajenos. No hacer commit, push ni despliegue sin instrucción explícita.
- Al cerrar: qué cambió, verificación real y limitaciones. No afirmar lo que no se ejecutó.

## Convenciones

- Archivos nuevos en snake_case, componentes en PascalCase y nombres del negocio en español; conservar las
  convenciones del archivo que se amplía.
- `const`, `async/await`, `===`, `?.` y `??`; comentarios sobre decisiones, no sobre lo obvio.
- Fechas de negocio en `America/Argentina/Buenos_Aires`.
- React: `frontend/CLAUDE.md`. Servidor (capas, controllers, permisos, dinero y concurrencia): `servidor/CLAUDE.md`.

## Secretos

No leer ni mostrar `.env` reales, tokens, contraseñas ni cadenas de conexión; usar los nombres y los `.example`.
`VITE_*` es público. No copiar permisos locales de otro proyecto ni habilitar bypass de permisos. Las reglas de
`.claude/settings.json` complementan estas instrucciones, pero no bloquean todos los comandos equivalentes.

## Terminado

Verificar lo afectado y comunicar resultados reales. La lógica de negocio nueva o corregida lleva prueba con caso
válido y error relevante (no hace falta en cambios solo de documentación o de configuración del agente). Sin
secretos, depuración, archivos temporales ni cambios de base no autorizados. Actualizar estos `CLAUDE.md` si
cambian rutas, comandos o arquitectura.
