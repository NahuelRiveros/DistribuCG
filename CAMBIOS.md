# Cambios del core

La versión del core es la primera de esta lista (spec: `docs/specs/core/versiones.md`). Cada cambio que se sube
se anota arriba de todo con una versión nueva:

- **mayor** (`2.0.0`): el proyecto tiene que tocar algo o se rompe → va con "Hacer en el proyecto:".
- **menor** (`1.1.0`): agrega algo nuevo; el proyecto sigue andando sin tocar nada.
- **parche** (`1.0.1`): arregla algo que ya existía.

`core_traer` muestra lo que llega entre la versión del proyecto y la de CoreSistem, y repite al final lo que hay que
hacer a mano.

## 3.2.0 — 2026-12-15

- **Cada navbar con su voz** (EST-25), en escritorio y en el menú del celular: `centrada` es editorial (mayúsculas
  chicas y espaciadas, sin íconos; en el celular, links grandes con la letra de títulos), `linea` es liviana (íconos
  finos), `oscura` es fuerte (letra de títulos en negrita, íconos gruesos; en el celular, mayúsculas y el activo con
  el fondo de la marca). La `clasica` se ve como siempre. Todo en `apariencia/navbar/navbar_style.js` (`TONOS_BARRA`
  y `MOVIL`).
- Lo mismo en el footer y el acceso (EST-26): footer `simple` solo texto (títulos con la letra de títulos, links sin
  íconos), footer `claro` editorial (títulos grandes, íconos finos); acceso `partido` con los diferenciales del negocio
  y sus íconos junto a la marca. El footer `completo` y el acceso `tarjeta` se ven como siempre.

## 3.1.1 — 2026-12-15

- Pruebas de la vitrina (`kit.spec.js`): el campo "Nombre" se busca como campo de texto, no por etiqueta. En un
  proyecto cuya marca contiene "nombre" (la plantilla: "[COMPLETAR nombre]") la búsqueda encontraba también el logo
  del navbar de la vista previa. El chequeo de "el botón no se mueve" espera a que termine la transición.

## 3.1.0 — 2026-12-15

- **El diseño, en un solo lugar** (EST-24): arriba de `frontend/src/proyecto/config/theme_config.js` van `estilo`,
  `estructura` y el nuevo `usarMarca`, con las opciones escritas al lado. `usarMarca = false` muestra el modelo tal cual,
  sin los colores ni las tipografías de la marca. Sin `usarMarca`, todo sigue como antes.
- Las pruebas de la vitrina (`kit.spec.js`) leen lo elegido en `theme_config.js`: cambiar el diseño no las rompe.

## 3.0.0 — 2026-12-15

- **El kit, ordenado por uso** (KIT-08): las piezas de `frontend/src/core/controls/ui/` pasan a carpetas `botones/`,
  `campos/`, `ventanas/`, `listas/`, `avisos/` y `pantalla/`. `estilos.js` queda en la raíz. No cambia nada de lo que
  se ve ni de cómo funciona: solo las rutas.

Hacer en el proyecto: corregir los imports del rubro que apunten a `controls/ui/<pieza>.jsx`:

| Carpeta nueva (`frontend/src/core/controls/ui/…`) | Piezas |
| --- | --- |
| `botones/` | `action_button`, `submit_button` |
| `campos/` | `input_field`, `select_field`, `textarea_field`, `combobox_field`, `search_field`, `quantity_input`, `image_upload_field`, `selector_opciones`, `formulario`, `form_error` |
| `ventanas/` | `modal`, `confirm_dialog`, `confirmar_con_motivo` |
| `listas/` | `data_grid`, `fila_lista`, `pagination`, `pestanas`, `pasos` |
| `avisos/` | `error_banner`, `error_boundary`, `estados_web`, `admin_empty_state`, `admin_spinner`, `ayuda_tooltip` |
| `pantalla/` | `pantalla_panel`, `admin_stat_card`, `etiqueta`, `precio` |

El test KIT-08 (`servidor/tests/core_kit.test.mjs`) avisa si queda alguna ruta vieja.

## 2.2.0 — 2026-12-15

- **Diseño de los cuatro modelos** (EST-21 a EST-23): cada uno tiene una idea propia. Minimalista "galería" (Geist,
  papel cálido y verde salvia), Moderno "marca joven" (Sora y Figtree, azul eléctrico y coral), Clásico "almacén de
  tradición" (Fraunces y Libre Franklin, verde botella, dorado y bordó) y Audaz "afiche" (Archivo Black en mayúsculas,
  negro y verde lima). Variables nuevas para títulos (`--kt-titulo-*`), botón al pasar el mouse
  (`--kt-boton-sombra-hover`, `--kt-boton-mover`) y acento sobre oscuro. Sin `estilo`, todo se ve como antes.
- Variantes pulidas: navbar `linea` con subrayado animado, `centrada` editorial, footer `claro` con titular y link al
  catálogo, acceso `partido` con textura. Con "reducir movimiento" del sistema, nada se mueve.

## 2.1.0 — 2026-12-14

- **Cuatro modelos completos** (EST-14 a EST-20): `estilo` = `minimalista`, `moderno`, `clasico` o el nuevo `audaz`.
  Cada uno cambia, además de colores y tipografías, la forma de botones, campos, pestañas, tarjetas y ventanas del kit
  (variables `--kt-boton-*`, `--kt-campo-*`, `--kt-tarjeta-*`) y trae su navbar, footer y acceso. La `estructura` del
  proyecto cambia solo las piezas que nombra. Sin `estilo`, todo se ve como antes.
- Variantes nuevas: navbar `linea` y `oscura`, footer `claro`. La vitrina (`/panel/kit`) prueba el modelo completo.

## 2.0.0 — 2026-12-14

- **Estructuras** (EST-06 a EST-13): además del `estilo`, un proyecto elige cómo se arma cada pieza de la tienda con
  `estructura` en `theme_config.js`: navbar `clasica` o `centrada`, footer `completo` o `simple`, ingreso y registro
  `tarjeta` o `partido` (foto opcional en `brandConfig.imagenAcceso`). Sin `estructura`, todo se ve como antes. Se
  prueban en `/panel/kit`; `nuevo_proyecto.mjs --estructura navbar=centrada` (`--estructuras` las lista).
- Lo que define el aspecto se juntó en `frontend/src/core/apariencia/` (navbar, footer, acceso y la aplicación del
  estilo), con `variantes/`, `piezas/` y la lógica en `use_navbar.js` y `use_footer.js`.

Hacer en el proyecto: si un archivo propio (rubro o `proyecto/`) importa alguna de estas rutas, cambiarla:

| Antes (`frontend/src/core/…`) | Ahora (`frontend/src/core/…`) |
| --- | --- |
| `controls/config/apply_brand_theme.js` | `apariencia/aplicar_apariencia.js` |
| `controls/config/aplicar_estilo.js` | `apariencia/aplicar_estilo.js` |
| `controls/layout/navbar/navbar.jsx` | `apariencia/navbar/navbar.jsx` |
| `controls/layout/navbar/navbar_permissions.js`, `navbar_style.js` | `apariencia/navbar/` (mismo nombre) |
| `controls/layout/navbar/navbar_{link,dropdown,desktop,mobile,userbox}.jsx` | `apariencia/navbar/piezas/` (mismo nombre) |
| `controls/layout/footer.jsx` | `apariencia/footer/footer.jsx` |
| `controls/acceso/auth_layout.jsx` | `apariencia/acceso/acceso_layout.jsx` (mismo `AuthLayout`) |

Con la plantilla nueva, `theme_config.js` trae `export const estructura = null;` comentada: en un proyecto que ya
existe no hace falta agregarla.

## 1.4.0 — 2026-12-14

- `node scripts/core_conectar.mjs`: reconecta un proyecto con CoreSistem cuando le falta `.git-core` (otra PC, un
  clon nuevo o la carpeta borrada). Sin opciones solo informa; `--conectar` lo apoya en la etiqueta de la versión
  del proyecto, sin tocar sus archivos (VER-07 a VER-10).
- `core_subir` ya no crea un `.git-core` vacío: `core_subir`, `core_traer` y `core_estado` recomiendan `core_conectar` (VER-11).
- Instrucciones para Claude: CLAUDE.md del proyecto hasta 6 KB (TOK-01), controllers con `datos`/`hecho` y sin
  try/catch también en el revisor, `frontend-design` solo para piezas únicas y `settings.json` sin permisos de un solo uso.

## 1.3.0 — 2026-11-30

- Errores del servidor: cada error inesperado (500) queda anotado en la tabla `error_servidor` (la crea el arranque)
  y el Administrador del sistema los ve en Configuración → Errores del servidor (`/panel/errores`). Sin el body ni
  datos personales, agrupados por huella y hasta 200 (ERR-01 a ERR-05).
- `FilaLista` en el celular angosto: si el título y el precio o los botones no entran juntos, estos bajan a otra línea.

## 1.2.0 — 2026-11-30

- Generador de piezas: `node scripts/nuevo.mjs entidad <rubro> <nombre> --crear` arma una lista del panel (modelo,
  esquemas, service, controller, router, test, API, hooks y pantalla con el kit) y dice qué conectar (GEN-01 a GEN-03).

## 1.1.0 — 2026-11-30

- Vitrina del kit en `/panel/kit` (menú Configuración, solo el Administrador del sistema): cada pieza con datos de
  ejemplo, su código y un selector para probar los estilos minimalista, moderno y clásico (KIT-07).
- `Pasos` entra en el celular angosto: letra más chica y guion si una palabra no entra.
- `aplicarEstilo` (`controls/config/aplicar_estilo.js`): la misma forma de aplicar un estilo en el arranque y en la vitrina.

## 1.0.0 — 2026-11-30

- Primera versión numerada. Incluye usuarios, permisos y roles, panel de gestión, ayuda, inicio de la tienda y
  ubicación; los módulos opcionales catálogo, pedidos y stock; el kit de componentes web; las consultas y
  respuestas reutilizables del servidor; los estilos minimalista, moderno y clásico; los moldes `_scaffold`, los
  skills genéricos y el trabajo con pocos tokens (`mapa.mjs`, `verificar.mjs --solo`).
- Versiones del core: este archivo, `core_traer` y `core_estado` muestran la versión, `core_subir` exige una
  versión nueva y `core_probar` prueba el core en una copia de cada proyecto antes de publicarlo.
