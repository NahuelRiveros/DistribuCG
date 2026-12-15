# Frontend de DistribuCG

Leer primero `../CLAUDE.md`. Este archivo complementa la guía raíz.

## Comandos (desde frontend)

`npm run dev`, `npm run lint`, `npm run build`, `npm run preview`,
`npm run test:e2e`. No hay runner de tests unitarios frontend configurado.
Playwright usa `tests/browser/`, API simulada y Vite en el puerto 4178;
ver `playwright.config.js`. No requiere el backend ni una base de datos.

## Arquitectura real

- Tres partes (ver `../README.md`): `src/core/` (reutilizable, se sube a CoreSistem), `src/proyecto/`
  (marca, colores, textos, logos y registros de rubros de este cliente) y `src/modules/<rubro>/`.
  El core nunca importa un rubro.
- `src/core/app/router.jsx` reúne las rutas de `src/core/app/routes/`.
- `src/modules/eccomerce_distribuidora/` contiene catálogo, administración, perfil,
  carrito, pedidos y sus APIs. Mantener el identificador `eccomerce_distribuidora` tal como está.
- `src/core/controls/ui/` contiene primitivas reutilizables, en carpetas por uso (`botones/`, `campos/`, `ventanas/`,
  `listas/`, `avisos/`, `pantalla/`; el detalle en `../docs/specs/core/componentes.md`). `core/controls/carrito/` recibe
  datos/adapters; no acoplarlo a endpoints del rubro. Los controles de pedidos son del rubro
  (`modules/eccomerce_distribuidora/pedidos/controles/`).
- `src/core/hooks/` es para hooks compartidos. Buscar también los del módulo antes de duplicar.
- `src/core/api/http.js` adjunta el token salvo `publicAccess`; ante 401 elimina el token
  y emite `auth:expired` excepto para login. Preservar el retorno interno seguro
  de `controls/acceso/return_to.js`.
- `src/core/auth/auth_context.jsx` maneja sesión; `controls/acceso/protected_route.jsx`
  controla acceso visual. El backend debe verificar los permisos por separado.

## Convenciones de React

- Controles genéricos en `src/core/controls/`; pantallas y lógica del rubro en `src/modules/`. Antes de crear
  una pieza, buscarla en la ficha del kit: `../docs/specs/core/componentes.md`.
- APIs con `src/core/api/http.js` y TanStack Query; mantener el adapter de persistencia del carrito, sin
  reemplazarlo por consultas independientes.
- Hooks antes de los returns condicionales. Cubrir carga, error recuperable, vacío y envío pendiente; labels,
  teclado y tamaños móviles.
- Reutilizar los tokens del tema y la marca; aplicar un skill no cambia la identidad.
- Un solo test de navegador: `npm --prefix frontend run test:e2e -- --project=desktop -g "texto del test"`
  (proyectos: `desktop`, `mobile`, `small-mobile`).

## Configuración y diseño

Los archivos `../proyecto/client_config.js`, `../proyecto/gate_config.js` y
`../rubros/eccomerce_distribuidora/order_config.js` se comparten con el backend. No duplicar sus valores en pantallas.
Identidad, colores y contenidos en `src/proyecto/config/` (`brand_config.js`, `theme_config.js`,
`home_config.js`, `footer_config.js`, `logo_config.js`) y el `storefront_config.js` del rubro;
navegación en `src/core/config/navbar_config/`.
Reutilizar tokens CSS y controles antes de agregar estilos o componentes.
El skill de diseño está en `.agents/skills/frontend-design/` y también en
`../.claude/skills/frontend-design/` para Claude. Aplicarlo respetando la marca existente.

## Datos y reglas de negocio

Leer `../docs/distribuidora-pedidos.md` para carrito, snapshots, estados y cobros.
El catálogo puede ser público según configuración; enviar y gestionar tienen permisos propios.
Los pedidos no descuentan stock y los cobros son registros manuales de dinero recibido.
Conservar reintentos idempotentes y errores dentro del flujo de la acción.
Usar React Hook Form y Zod para formularios, TanStack Query donde corresponda,
y el adapter existente para persistencia del carrito.
Cubrir carga, error, vacío, teclado y anchos de 320, 390 y 1440 px.

`VITE_API_URL` controla la API. Las direcciones públicas de respaldo viven en
`../proyecto/deployment_config.js`: producción usa `https://distribucg.onrender.com/api`.
`src/core/api/api_url.js` valida la URL durante el build y al crear el cliente HTTP;
rechaza el dominio del proyecto anterior. Revisar las variables de Vercel,
que tienen prioridad sobre el respaldo. No asumir mismo origen.

## Skill frontend-design

El skill frontend-design ya existía en `frontend/.agents/skills/frontend-design/`.
Su copia en `.claude/skills/` permite invocarlo desde Claude en la raíz; conservar la licencia
y mantener ambas copias iguales si se actualiza ese skill.
