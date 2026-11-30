# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## DistribuCG

Guía de trabajo para Claude Code en este repositorio. Adaptada de `../dynamic-gym`
a la estructura y los comandos reales de DistribuCG. Las instrucciones explícitas
del usuario tienen prioridad; no volver a pedir una autorización ya otorgada.

## Proyecto y fuentes de verdad

Distribuidora con catálogo, presentaciones de productos, carrito invitado y de cuenta,
notas de pedido, cobros manuales e importación de productos.
El proyecto es solo distribuidora: gimnasio, kinesiología, indumentaria, stock/kiosco y
`proyecto_futuro` se eliminaron. El bootstrap borra las tablas viejas de los rubros retirados
en cada arranque (`servidor/src/proyecto/tablas_retiradas.js`); no volver a agregar código
de esos rubros.


**Core, proyecto y rubro** (spec `docs/specs/cambios/2026-11-separar-core.md`): lo reutilizable vive en
`core/` (raíz, compartido), `frontend/src/core/` y `servidor/src/core/`; lo de este cliente en `proyecto/`,
`frontend/src/proyecto/` y `servidor/src/proyecto/`; el negocio en `rubros/eccomerce_distribuidora/` (config
compartida), `frontend/src/modules/eccomerce_distribuidora/` y `servidor/src/modulos/eccomerce_distribuidora/`.
El core nunca importa un rubro (test COR-01); lee lo del cliente solo de `proyecto/`. El core se sube además a
https://github.com/NahuelRiveros/CoreSistem.git con `node scripts/core_subir.mjs` y se traen las mejoras hechas allá con
`node scripts/core_traer.mjs` (`--subir`/`--traer` para hacerlo; solo
lo de `core_lista.txt` ya commiteado). `plantilla_proyecto/` es el `proyecto/` genérico que copia
`scripts/nuevo_proyecto.mjs` en un proyecto nuevo: si se agrega un archivo a `proyecto/` que el core lee,
sumar su versión genérica a la plantilla.

- `proyecto/gate_config.js`: módulos de la instalación; solo `eccomerce_distribuidora` está activo.
  Frontend (`core/config/gate_config.js`) y servidor (`core/configuracion_servidor/gate_config.js`) re-exportan este mismo
  archivo. Decide qué tablas crea el bootstrap; no cambiarlo como un simple ajuste visual.
- `proyecto/client_config.js`: cliente activo, acceso público, políticas de la tienda y el carrito (`tienda`),
  datos de transferencia y datos fiscales de quien factura (`emisorFiscal`).
- `proyecto/deployment_config.js`: nombre, URLs públicas y carpeta de Cloudinary de esta instalación.
- El resto de la configuración y las reglas del negocio (pedidos, precios, marcas, unidades, fiscal, importación)
  está en `servidor/src/modulos/eccomerce_distribuidora/CLAUDE.md`: leerlo antes de un cambio de negocio.
- `docs/specs/`: especificaciones (SDD). Reglas con código (`USU-03`…) y su test; antes de programar un
  cambio se escribe y aprueba su spec de cambio. Ver `docs/specs/README.md`.
- `docs/distribuidora-pedidos.md`: contrato y reglas del pedido; leer para cambios de negocio.
- Ante diferencias entre comentarios y código, comprobar rutas, servicios y tests antes de concluir.

## Stack y estructura

JavaScript ESM y JSX; no introducir TypeScript. React 19, Vite, Tailwind 4,
React Router, TanStack Query, axios, React Hook Form y Zod en el frontend.
Express 5, Sequelize 6 y PostgreSQL en el servidor, con Zod para validar la entrada (`validar` del core).

Mapa del proyecto: `node scripts/mapa.mjs`. El árbol de carpetas y los dos marcos (tienda y panel) están en
`frontend/src/modules/eccomerce_distribuidora/CLAUDE.md`.
No existen `servidor/src/nucleo/`, `models_v2/`, ni `frontend/src/components/ui/`
en esta instalación. No copiar imports o fixtures del gimnasio suponiendo que existen.
Las carpetas `_scaffold/` son moldes para crear módulos nuevos: la app no las usa.

## Comandos reales (desde la raíz)

No hay package.json raíz ni workspaces; cada paquete instala sus dependencias.

| Acción | Comando |
| --- | --- |
| Instalar frontend | `npm --prefix frontend ci` |
| Instalar servidor | `npm --prefix servidor ci` |
| Frontend local | `npm --prefix frontend run dev` |
| Servidor local | `npm --prefix servidor run dev` (ver protección de base) |
| Lint del frontend | `npm --prefix frontend run lint` |
| Build del frontend | `npm --prefix frontend run build` |
| Reglas unitarias | `npm --prefix servidor test` |
| Integración PostgreSQL | `npm --prefix servidor run test:integration` |
| Navegador | `npm --prefix frontend run test:e2e` |
| **Todo, con salida resumida** | `node scripts/verificar.mjs` (tests del servidor, lint y build); `--rapido` (sin build), `--completo` (más integración y Playwright), `--detalle` (salida completa de lo que falle) |
| Scripts de datos y producción (los corre el usuario) | ver `servidor/CLAUDE.md` |

Un solo test: `node --test --test-name-pattern="carrito" servidor/tests/ux_rules.test.mjs`;
en Playwright, `npm --prefix frontend run test:e2e -- --project=desktop -g "texto del test"`
(proyectos: `desktop`, `mobile`, `small-mobile`).

No hay Vitest, MSW ni Supertest configurados. El lint del servidor lo corre `verificar.mjs` (paso "Lint del servidor").
No anunciar que se ejecutó una suite inexistente.

Para ahorrar tokens: verificar con `node scripts/verificar.mjs` (o filtrando la salida a totales y fallas)
en vez de leer la salida completa, y correr solo lo afectado mientras se trabaja. Lo pesado lo corre GitHub
Actions en cada push (`.github/workflows/verificar.yml`: servidor con PostgreSQL propio, lint, build y
Playwright). El hook `.githooks/pre-commit` corre `--rapido` antes de cada commit; se activa una vez por copia
del repo con `git config core.hooksPath .githooks`.
`npm --prefix servidor test` corre todos los `servidor/tests/*.test.mjs`; la integración apunta a
`checkout.integration.mjs`.

## Gastar pocos tokens (`docs/specs/core/trabajo_con_claude.md`)

- Empezar con `node scripts/mapa.mjs` y la spec del área; buscar con Grep antes de abrir archivos.
- Probar lo tocado con `node scripts/verificar.mjs --solo <servidor|frontend|lint|build>`.
- El detalle va a la spec o al `CLAUDE.md` de su carpeta, no a este archivo.

## Base de datos y pruebas

- Proteger los datos de negocio. No ejecutar migraciones, DDL, seeds, escrituras de prueba,
  scripts de mantenimiento ni sincronizaciones contra la base real como verificación.
- El arranque de `server.js` ejecuta bootstrap y seed; el bootstrap existente puede hacer
  `sync({ alter: true })`. Arrancar el backend no es una comprobación de solo lectura.
  Verificar un destino de desarrollo aislado antes de iniciarlo.
- Un cambio de esquema/modelos requiere una petición que lo incluya o una decisión explícita.
- Detalle de esquemas, tests de integración y Playwright: `servidor/CLAUDE.md`.

## Forma de trabajar

- Explicar en español simple el objetivo y, antes de tocar más de cinco archivos, el plan.
- Revisar `git status`, las instrucciones aplicables y las implementaciones cercanas.
  Respetar cambios del usuario, la rama actual y los worktrees existentes.
- Buscar primero controles, hooks, servicios y configuración reutilizables.
- Continuar autónomamente con el trabajo autorizado. Preguntar solo por decisiones de negocio
  que no se puedan resolver con el código/documentación o por acciones fuera de alcance.
- Cambios enfocados; no extender una tarea con refactors ajenos.
- No hacer commit, push o despliegue salvo instrucción explícita del usuario.
- Al cerrar: qué cambió, verificación real y limitaciones. No afirmar que pasó lo que no se ejecutó.

## Convenciones de implementación

- Archivos nuevos en snake_case; componentes en PascalCase; nombres del negocio en español.
  Conservar convenciones existentes cuando se amplía un archivo.
- `const`, `async/await`, `===`, `?.` y `??`; comentarios sobre decisiones, no sobre lo obvio.
- React: controles genéricos en `controls/`; pantallas y lógica del rubro en `modules/`.
  APIs con el cliente `api/http.js`; usar TanStack Query y los patrones existentes para datos.
  Mantener el adapter de persistencia del carrito, sin reemplazarlo por consultas independientes.
- Hooks antes de returns condicionales. Cubrir carga, error recuperable, vacío y envío pendiente.
  Formularios con React Hook Form/Zod cuando corresponda; labels, teclado y tamaños móviles.
- Reutilizar los tokens de tema y configuración de marca; no cambiar la identidad por aplicar un skill.
- Servidor: rutas autorizan, controladores adaptan HTTP y servicios contienen negocio/SQL.
  Mantener los contratos existentes `{ ok, data, mensaje, codigo, ... }`.
  Los controladores actuales usan try/catch: no quitarlos sin verificar el manejo de errores.
- Validar body/query/params con las utilidades reales; no inventar `req.datos` ni middlewares.
  Usar allowlists de campos y parámetros SQL; no interpolar entradas del usuario.
- Dinero, envío, fusión del carrito y operaciones concurrentes: conservar transacciones,
  locks y claves de idempotencia. Revisar `services/common/` y tests existentes.
- Autorización efectiva en servidor, incluyendo propietario del recurso y módulo habilitado.
  Las rutas del personal usan `requirePermiso(...)` (alcanza con uno) y la interfaz `permisos`/`cumpleAcceso`;
  no asumir privilegios por nombre de rol. `requireRole` queda para `super_admin` y módulos apagados.
  Un permiso nuevo se agrega en `core/permisos_config.js` (core) o `proyecto/permisos_rubros.js` (rubro) y lo sincroniza el arranque (`sincronizarPermisos`).
- Para fechas de negocio usar explícitamente `America/Argentina/Buenos_Aires`.
- Neon: evitar N+1, listas ilimitadas y polling nuevo sin necesidad. El polling existente de
  pedidos es parte del comportamiento actual: evaluar su necesidad antes de cambiarlo.

## Secretos y permisos de Claude

No leer ni mostrar archivos .env reales, tokens, contraseñas o cadenas de conexión.
Variables y scripts que leen `.env.produccion`: `servidor/CLAUDE.md`.
Consultar nombres y ejemplos sanitizados; `VITE_*` es público. No copiar permisos locales
de otro proyecto ni habilitar bypass de permisos. `.claude/settings.json` conserva permisos
existentes y agrega comandos de verificación y restricciones del flujo importado.
Las reglas de herramientas complementan estas instrucciones; no garantizan bloquear todos
los comandos equivalentes de otras shells.

## Skills y revisión

Skills en `.claude/skills/`: `feature`, `api-endpoint`, `react-component`,
`crud-admin`, `auth-rbac`, `dominio-distribuidora`, `e2e-test`, `pre-pr`,
`security-audit`, `perf-audit`, `frontend-design`.
Usar cada uno según el trabajo, no ejecutar auditorías completas para cualquier cambio.
El revisor `.claude/agents/code-reviewer.md` revisa en solo lectura cuando se solicita
una revisión independiente; no exige delegar todo trabajo.

Las dos copias del skill frontend-design: ver `frontend/CLAUDE.md`.

## Definición de terminado

Verificar lo afectado con los comandos disponibles y comunicar resultados reales.
Agregar pruebas para lógica de negocio nueva o corregida, con caso válido y error relevante.
No exigir tests nuevos para cambios puramente documentales o de configuración del agente.
Sin secretos, depuración accidental, archivos temporales o cambios de base no autorizados.
Actualizar estas instrucciones si cambian rutas, comandos o arquitectura.
