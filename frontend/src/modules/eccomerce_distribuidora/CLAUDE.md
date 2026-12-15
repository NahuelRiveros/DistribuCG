# Estructura y marcos (DistribuCG)

Complementa `../../../../CLAUDE.md`. Para un resumen actualizado: `node scripts/mapa.mjs`.

```text
core/                              core compartido por frontend y servidor: permisos, fiscal, límites de importación
proyecto/                          config compartida de este cliente (gate, client, deployment, permisos de rubros)
rubros/eccomerce_distribuidora/    config compartida del rubro (pedidos, unidades, importación)
plantilla_proyecto/                versión genérica de las carpetas proyecto/ para un proyecto nuevo
frontend/src/
  main.jsx, index.css              arranque y estilos base
  core/app/router.jsx, routes/     rutas del core (las del rubro las aporta su módulo)
  core/auth/                       sesión y permisos de interfaz
  core/api/                        cliente HTTP y APIs comunes
  core/apariencia/                 navbar, footer, ingreso y registro: estilo y variantes (docs/specs/core/estilos.md)
  core/controls/                   controles compartidos, marcos, carrito, catálogo, importación
  core/controls/layout/panel/      marco del panel de gestión (/panel): menú lateral por rol
  core/controls/ui/                campos, modal, data_grid, confirm_dialog
  core/modules/                    pantallas del core (usuarios, panel, home, ayuda) y molde _scaffold
  core/hooks/, core/utils/, core/config/   hooks, utilidades, navegación
  proyecto/config/, proyecto/assets/       marca, colores, textos y logos del cliente
  proyecto/modulos_activos.js      registro de rubros: datos (menús, footer, login); lo leen los tests de Node
  proyecto/pantallas_modulos.jsx   registro de rubros: rutas, proveedor, ícono del navbar, resumen del panel, inicio
  modules/eccomerce_distribuidora/ todo el rubro: modulo.js (datos), modulo_pantallas.jsx, rutas.jsx,
                                   menu.js, storefront_config.js, pantallas, API y pedidos/controles/
servidor/src/
  server.js                        arranque con bootstrap/seed
  core/app.js                      app Express
  core/routes/ -> controllers/ -> services/  capas del CORE (usuarios, permisos, sistema, home, ubicación)
  core/services/common/            reglas compartidas y utilidades del core (carrito, mails, paginación)
  core/models/, core/database/     modelos, conexión, bootstrap y seeds del core
  core/middleware/                 autenticación, roles y módulos
  core/configuracion_servidor/     entorno, Cloudinary y ARCA
  proyecto/modulos.js              módulos de rubro instalados (el core solo recorre esta lista)
  proyecto/tablas_retiradas.js     tablas de instalaciones anteriores que borra el arranque
  modulos/eccomerce_distribuidora/
    modulo.js                      manifiesto: modelos en orden, rutas, arranque y seed
    models/index.js                modelos y relaciones del rubro (re-exporta los del core)
    routes/ controllers/ services/ seed/   todo lo del rubro
servidor/tests/                    node:test y PostgreSQL local (core_estructura.test.mjs es del core)
frontend/tests/browser/            Playwright con API simulada
```

Dos marcos en `core/app/router.jsx`: la tienda (`AppLayout`, navbar y footer) y el panel de gestión
(`PanelLayout`). Todo lo que maneja el personal va en `core/app/routes/panel.routes.jsx` y su menú se arma en
`core/config/navbar_config/panel_gestion.js` reutilizando los ítems (roles y `modulo`) de cada dropdown; los
grupos de un rubro salen de `menu.panel` de su `modulo.js`. El core nunca importa archivos de un rubro:
los recibe de los registros de `frontend/src/proyecto/` y de `servidor/src/proyecto/modulos.js`.
El resumen del inicio sale de `GET /api/distribuidora/panel/resumen`, filtrado por rol en el servidor.
La Ayuda del panel (`/panel/ayuda`, spec `core/ayuda.md`) junta los temas del core (`core/modules/ayuda/temas_core.js`)
y los del rubro (`modules/eccomerce_distribuidora/ayuda/temas.js`, vía `modulo.js` › `ayuda`); cada uno ve los temas de
las pantallas que puede abrir. Si cambia una regla o una pantalla, actualizar su tema (el test `ayuda.test.mjs` valida
que los códigos de regla citados existan).
