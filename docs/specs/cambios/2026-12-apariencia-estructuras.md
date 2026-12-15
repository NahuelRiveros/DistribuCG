# Cambio: estructuras de navbar, footer y acceso, y carpeta única de apariencia

| Estado | Pedido por | Fecha | Spec del módulo |
| --- | --- | --- | --- |
| Hecha | Dueño del proyecto | 2026-12-14 (aprobada y hecha el mismo día) | [core/estilos.md](../core/estilos.md) |

## Por qué

Hoy un proyecto puede elegir un **estilo** (`minimalista`, `moderno`, `clasico`): cambia colores, esquinas, sombras y
tipografías, pero la página siempre está armada igual. Hay un solo navbar, un solo footer y una sola pantalla de
ingreso y registro. Para que cada cliente tenga una tienda distinta hace falta poder elegir también **cómo está
armada** cada pieza principal, sin copiar ni reescribir componentes en el proyecto.

Además, lo que define el aspecto está repartido en `controls/config/`, `controls/layout/` y `controls/acceso/`.
Cuesta encontrar dónde se cambia cada cosa. Este cambio junta todo en una carpeta con nombres claros.

## Idea

Un **tema** es la suma de dos elecciones, las dos en `frontend/src/proyecto/config/theme_config.js`:

```js
export const estilo = "moderno";        // cómo se ve: colores, esquinas, sombras y tipografías (ya existe)
export const estructura = {             // cómo está armada cada pieza (nuevo)
  navbar: "centrada",                   // "clasica" | "centrada"
  footer: "simple",                     // "completo" | "simple"
  acceso: "partido",                    // "tarjeta" | "partido"  (ingreso, registro y recuperar contraseña)
};
export const themeConfig = { … };       // colores propios del cliente, encima de todo (ya existe)
```

Sin `estructura`, o sin una de sus piezas, se usa la variante por defecto, que es la actual. Los proyectos que ya
existen se ven igual que hoy.

## Requisitos

Siguen la numeración de `EST` (hoy llega a EST-05).

| Código | Requisito | Estado |
| --- | --- | --- |
| EST-06 | `estructura` en `theme_config.js` elige una variante para `navbar`, `footer` y `acceso`. Sin `estructura`, o sin una pieza, se usa la variante por defecto (`clasica`, `completo`, `tarjeta`), que se ve igual que hoy. Se comprueba comparando capturas antes y después. | ✅ |
| EST-07 | Una variante que no existe, o una pieza desconocida, se avisa en la consola con las opciones válidas y se usa la variante por defecto: la página no se rompe. | ✅ |
| EST-08 | `core/estructuras.js` es el catálogo: cada pieza con sus variantes (clave, nombre, descripción) y cuál es la por defecto. Lo leen la web, los scripts y los tests. Un test controla que cada variante del catálogo tenga su componente y que no haya componentes fuera del catálogo. | ✅ |
| EST-09 | Todas las variantes de una pieza usan la misma lógica: navbar (menú filtrado por rol, sesión, "Ingresar" con vuelta a la página, menú del celular), footer (`footer_config.js`, contactos y módulos activos) y acceso (formularios de ingreso, registro y recuperación). Una variante no lee `navbar_config` ni `footer_config` directamente; un test lo controla. | ✅ |
| EST-10 | Cada variante funciona en celular (360 px) y en escritorio: sin scroll horizontal, menú del celular operable, botones de al menos 44 px y "Saltar al contenido", `aria-label` del `nav` y un solo `h1` en las pantallas de acceso. | ✅ |
| EST-11 | La vitrina del kit (`/panel/kit`) deja probar cada variante de estructura junto con el estilo, sobre la página entera y sin tocar la configuración. Al salir de la vitrina vuelve la del proyecto. | ✅ |
| EST-12 | Lo que define la apariencia vive en `frontend/src/core/apariencia/` (ver "Carpetas"). Fuera de esa carpeta nadie importa una variante: solo la pieza que la elige (`navbar.jsx`, `footer.jsx`, `acceso_layout.jsx`). Un test lo controla. | ✅ |
| EST-13 | `node scripts/nuevo_proyecto.mjs --estructura navbar=centrada,footer=simple` escribe la `estructura` en el `theme_config.js` nuevo, rechaza piezas o variantes que no existen y `--estructuras` las lista. | ✅ |

**Fuera de alcance:** el marco del panel de gestión (`panel_layout`, menú lateral), las tarjetas de producto, la
portada (`home`) y un navbar lateral. Se pueden sumar después con el mismo mecanismo y su propia spec.

## Carpetas

### Antes

```
core/estilos.js
frontend/src/core/controls/
├── config/      aplicar_estilo.js, apply_brand_theme.js, home_iconos.js
├── acceso/      auth_layout.jsx, protected_route.jsx, return_to.js, boton_google.jsx, acceso.js
└── layout/      app_layout.jsx, anuncios_banner.jsx, footer.jsx, panel/, navbar/ (8 archivos mezclados)
```

### Después

```
core/
├── estilos.js                     cómo se ve (sin cambios)
└── estructuras.js                 NUEVO: catálogo de variantes por pieza

frontend/src/core/apariencia/      TODO lo que define el aspecto de la tienda
├── aplicar_apariencia.js          ← controls/config/apply_brand_theme.js (estilo + colores + fuentes)
├── aplicar_estilo.js              ← controls/config/aplicar_estilo.js
├── elegir_variante.js             NUEVO: lee `estructura`, avisa y usa la por defecto (EST-06, EST-07)
│
├── navbar/
│   ├── navbar.jsx                 elige la variante
│   ├── use_navbar.js              NUEVO: la lógica compartida (EST-09)
│   ├── navbar_permissions.js      ← layout/navbar/
│   ├── navbar_style.js            ← layout/navbar/
│   ├── piezas/                    lo que comparten las variantes
│   │   ├── navbar_link.jsx, navbar_dropdown.jsx, navbar_desktop.jsx
│   │   └── navbar_mobile.jsx, navbar_userbox.jsx
│   └── variantes/
│       ├── navbar_clasica.jsx     la actual (por defecto)
│       └── navbar_centrada.jsx    NUEVA: logo al centro y links en una segunda fila
│
├── footer/
│   ├── footer.jsx                 elige la variante
│   ├── use_footer.js              NUEVO: datos de footer_config, contactos y módulos
│   ├── piezas/footer_links.jsx    FooterColumn, FooterLink, ExternalFooterLink (hoy dentro de footer.jsx)
│   └── variantes/
│       ├── footer_completo.jsx    el actual (por defecto)
│       └── footer_simple.jsx      NUEVO: una franja con logo, links y contacto
│
└── acceso/
    ├── acceso_layout.jsx          ← controls/acceso/auth_layout.jsx; elige la variante
    └── variantes/
        ├── acceso_tarjeta.jsx     la actual (por defecto)
        └── acceso_partido.jsx     NUEVA: panel de marca a un lado y formulario al otro (en celular, apilado)
```

Lo que **no** es apariencia se queda donde está:

- `controls/acceso/`: protección de rutas, `return_to`, botón de Google.
- `controls/layout/`: `app_layout.jsx`, que arma la página con navbar y footer, `anuncios_banner.jsx` y `panel/`.
- `controls/config/home_iconos.js`.

Regla para ubicar cualquier cosa: **"¿cambia cómo se ve o cómo está armada la tienda?" → `core/apariencia/`.**
Dentro de cada pieza: `variantes/` son las formas de armarla, `piezas/` lo que comparten y `use_*.js` la lógica.

## Diseño

- **API y base de datos:** sin cambios.
- **Cómo se elige:** `elegir_variante.js` exporta `varianteDe(pieza)`. Lee `estructura` de `theme_config.js`, la
  valida contra `core/estructuras.js` y devuelve la clave. Cada pieza tiene un mapa `{ clave: Componente }` y
  renderiza el que corresponde. Se resuelve una vez al cargar la página, no en cada render.
- **Lógica compartida:** `use_navbar()` devuelve `config` filtrada por rol, `usuario`, `cargando`, `returnTo` y el
  estado del menú del celular, que se cierra al pasar a escritorio. Sale tal cual de lo que hoy hace `navbar.jsx`.
  `use_footer()` hace lo mismo con lo que hoy calcula `footer.jsx`. Las variantes solo dibujan.
- **Acceso:** `login_page.jsx`, `register_page.jsx` y `recovery_page.jsx` cambian solo la ruta del import. Siguen
  pasando `title`, `subtitle` y `children`, y la variante decide el marco.
- **Colores:** las variantes nuevas usan solo variables (`--kt-*`, `neutral`, `radius`, `shadow`). Así combinan con
  cualquier estilo y con los colores del cliente, y siguen valiendo EST-02 y el contraste.
- **Vitrina:** `kit_page.jsx` suma un selector por pieza junto al de estilo y usa el mismo mecanismo de "probar y
  restaurar" que ya tiene para los estilos.
- **Configuración:** `plantilla_proyecto/frontend/src/proyecto/config/theme_config.js` suma la `estructura`
  comentada con sus opciones, para que un proyecto nuevo la vea. En DistribuCG no se agrega: se ve igual que hoy.
- **Versión del core:** `2.0.0` (mayor). Los archivos se mueven, y un proyecto cuyo rubro importe
  `core/controls/layout/navbar/…`, `footer.jsx`, `auth_layout.jsx` o `controls/config/aplicar_estilo.js` tiene que
  cambiar la ruta. En `CAMBIOS.md` va un "Hacer en el proyecto:" con la tabla de rutas viejas y nuevas. En
  DistribuCG ningún archivo de `proyecto/` ni del rubro importa esas rutas.

## Tareas

Por etapas. Cada etapa deja todo andando y se verifica antes de pasar a la siguiente.

Notas al hacerlo: lo que ninguna variante puede perder (saltar al contenido y el menú del celular) quedó en
`navbar.jsx`, fuera de las variantes. La vista previa del acceso en la vitrina usa un `h2` (`muestra`) para no
repetir el `h1` de la página. Las reglas pasaron a [core/estilos.md](../core/estilos.md).

**Etapa 1: mover y ordenar, sin cambiar nada visible**
1. [x] Tests de EST-12 (rutas) y capturas de referencia de la tienda, ingreso y registro en celular y escritorio.
2. [x] Crear `frontend/src/core/apariencia/` y mover los archivos con `git mv`, para conservar la historia.
   Actualizar los imports: `main.jsx`, `router.jsx`, `app_layout.jsx`, páginas de usuarios, `kit_page.jsx`,
   `navbar_config/main.js`, `panel_inicio_page.jsx` y `ayuda_temas.js`.
3. [x] Actualizar las rutas citadas en docs y CLAUDE.md (`core/estilos.md`, `core/panel.md`, `core/sistema.md`,
   `cambios/2026-11-separar-core.md` como nota, el CLAUDE.md del rubro y las fichas de `docs/specs/core/`).
4. [x] `node scripts/verificar.mjs` en verde y capturas iguales.

**Etapa 2: mecanismo de variantes**
5. [x] Tests de EST-06, EST-07 y EST-08 (fallan al principio).
6. [x] `core/estructuras.js`, `elegir_variante.js` y separar `use_navbar.js` y `use_footer.js` (EST-09). Las
   variantes actuales pasan a `variantes/` como `clasica`, `completo` y `tarjeta`.

**Etapa 3: variantes nuevas**
7. [x] `navbar_centrada.jsx`, `footer_simple.jsx` y `acceso_partido.jsx`, con pruebas Playwright de EST-10 en
   celular y escritorio, combinadas con los tres estilos.

**Etapa 4: vitrina, plantilla y cierre**
8. [x] Selector de estructura en `/panel/kit` (EST-11) y su prueba en `kit.spec.js`.
9. [x] `plantilla_proyecto` y, si se aprueba, `nuevo_proyecto.mjs --estructura` (EST-13).
10. [x] `node scripts/verificar.mjs --completo` en verde.
11. [x] Pasar EST-06 a EST-13 a `core/estilos.md`, que pasa a llamarse "Apariencia: estilos y estructuras". Sumar
    `2.0.0` en `CAMBIOS.md` con la tabla de rutas y marcar este cambio como hecho.

## Preguntas abiertas

Respondidas el 2026-12-14: se aceptan las cuatro propuestas (ver "Decisiones").

1. ❓ **Variantes de la primera entrega.** Propuesta: navbar `clasica` + `centrada`, footer `completo` + `simple` y
   acceso `tarjeta` + `partido`. Dos por pieza alcanzan para probar el mecanismo; después se suman más sin tocar la
   base. ¿Hace falta alguna otra desde el principio (por ejemplo, navbar con buscador grande)?
   **Respuesta:** se acepta la propuesta (2026-12-14).
2. ❓ **Panel de marca en el acceso `partido`.** Propuesta: fondo con el color de marca, logo y `brandConfig.tagline`,
   y si el proyecto lo define, una foto opcional en `brandConfig.imagenAcceso`. Sin foto se ve igual de bien.
   **Respuesta:** se acepta la propuesta (2026-12-14).
3. ❓ **Temas armados.** ¿Se quieren combinaciones con nombre (por ejemplo `tema: "tienda_moderna"` = estilo
   `moderno` + navbar `centrada` + …)? Propuesta: no por ahora. Con `estilo` + `estructura` alcanza, y los temas se
   pueden agregar después como atajo sin cambiar nada de esto.
   **Respuesta:** se acepta la propuesta (2026-12-14).
4. ❓ **`nuevo_proyecto.mjs --estructura` (EST-13).** Propuesta: sí, es chico y hace lo mismo que `--estilo`.
   **Respuesta:** se acepta la propuesta (2026-12-14).

## Decisiones

| Fecha | Decisión |
| --- | --- |
| 2026-12-14 | Primera entrega: navbar `clasica` + `centrada`, footer `completo` + `simple`, acceso `tarjeta` + `partido`. |
| 2026-12-14 | Acceso `partido`: color de marca, logo y `brandConfig.tagline`; foto opcional en `brandConfig.imagenAcceso`. |
| 2026-12-14 | Sin temas con nombre por ahora. |
| 2026-12-14 | `nuevo_proyecto.mjs --estructura` entra (EST-13). |

## Riesgos

- **Mover archivos del core.** Los otros proyectos lo reciben con `core_traer` (mezcla de git): si alguno modificó uno
  de los archivos movidos, va a tener un conflicto para resolver a mano. Por eso es una versión mayor con la tabla
  de rutas, y la etapa 1 va sola, sin cambios visibles.
- **Separar la lógica del navbar.** Ahí están el menú del celular, los permisos por rol y la vuelta después de
  ingresar. Se mueve sin reescribirla, y las pruebas de la tienda (`storefront.spec.js`) más las capturas tienen que
  seguir iguales.
- **Combinaciones.** 3 estilos × 2 × 2 × 2 variantes: las pruebas de EST-10 recorren cada variante con los tres
  estilos, no todas las combinaciones entre piezas, porque las piezas no dependen entre sí.
- **Base de datos, Neon y Render:** sin impacto. Es solo frontend.
