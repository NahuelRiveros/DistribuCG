# Apariencia: estilos y estructuras (`EST`)

## Objetivo

Que un proyecto nuevo elija cómo se ve (minimalista, moderno o clásico) con una línea, y que todo el sistema
(tienda, panel, módulos y rubros) cambie a la vez, sin reescribir pantallas. Y que elija también cómo está armada cada
pieza principal de la tienda (navbar, footer, ingreso y registro), sin copiar componentes al proyecto.

## Cómo funciona

- Cada estilo es un juego de **variables** (`core/estilos.js`, lo leen la web y los scripts):
  - colores de marca `--kt-*` (botón principal, compra, fondos, textos, bordes, acento);
  - grises `--color-neutral-50…950`: todos los `slate-*` y `gray-*` del código apuntan ahí;
  - esquinas `--radius-lg/xl/2xl/3xl` (las de `rounded-xl`, `rounded-2xl`…);
  - sombras `--shadow-sm` y `--shadow-lg`;
  - tipografías (`--kt-font-display`, `--kt-font-body`, `--font-sans`), libres de Google Fonts. Solo se descargan
    las del estilo elegido.
- El proyecto lo elige en `frontend/src/proyecto/config/theme_config.js` (`export const estilo = "moderno";`) o al
  crearlo: `node scripts/nuevo_proyecto.mjs --tipo ecommerce --estilo moderno` (`--estilos` los lista).
- Encima del estilo se aplican los colores propios del cliente (`themeConfig`) y sus tipografías
  (`brandConfig.fuentes`), si las tiene: el estilo es el punto de partida, la marca manda.
- Sin `estilo` (o `null`), todo queda como siempre: los proyectos de antes no cambian.

| Estilo | Idea | Tipografías |
| --- | --- | --- |
| `minimalista` | Galería: tinta negra sobre papel cálido, mucho aire, acento verde salvia, títulos apretados. | Geist |
| `moderno` | Marca joven: azul eléctrico, acento coral y fucsia para comprar; píldoras que se elevan al pasar el mouse. | Sora y Figtree |
| `clasico` | Almacén de tradición: serifa con carácter, verde botella, dorado y bordó sobre crema, bordes finos. | Fraunces y Libre Franklin |
| `audaz` | Afiche: títulos en mayúsculas, negro, blanco y verde lima, bordes gruesos, sombras duras; el botón se hunde al hacer clic. | Archivo Black y Archivo |

Toman principios de sistemas de diseño públicos (contraste, jerarquía, espacio, tamaños para el dedo), nunca la
marca de una empresa: ni logos, ni colores exactos de marca, ni tipografías propietarias.

## Modelos completos

Cada estilo es un **modelo completo** (EST-14 a EST-20): además de colores y tipografías, define la forma de los
controles del kit y trae su navbar, footer y acceso.

| | Minimalista | Moderno | Clásico | Audaz |
| --- | --- | --- | --- | --- |
| Botones | rectos (4 px), peso medio | píldora, sombra de color que crece al pasar | esquina mínima, versalitas | rectos, borde y sombra dura, mayúsculas; se levantan al pasar y se hunden al hacer clic |
| Campos | solo una línea abajo | rellenos, línea abajo | borde fino | borde de 2 px |
| Tarjetas | borde fino, sin sombra | sin borde, sombra suave | borde crema | borde de 2 px y sombra dura |
| Navbar / footer / acceso | `linea` / `claro` / `tarjeta` | `clasica` / `completo` / `partido` | `centrada` / `simple` / `tarjeta` | `oscura` / `completo` / `partido` |

- La forma va en variables: `--kt-boton-*`, `--kt-pestana-radio`, `--kt-campo-*` y `--kt-tarjeta-*`. Sus valores de
  siempre están en `frontend/src/index.css` (`:root`), así que sin modelo nada cambia.
- Las usan las clases del kit (`controls/ui/estilos.js`: `claseBoton`, `CAMPO_FORMA`, `CAMPO_ESTADO`, `CAMPO`,
  `TARJETA_FORMA`) y `InputField`, `SelectField`, `TextareaField`, `ComboboxField`, `QuantityInput`, `Pestanas`,
  `SelectorOpciones`, `Modal` y `Tarjeta`. La tienda y el panel cambian juntos.
- Las pantallas con botones o campos escritos a mano toman los colores, la tipografía y las esquinas del modelo, pero
  no su forma: pasarlas al kit es KIT-05.
- `estructura` del proyecto cambia solo las piezas que nombra, encima de la del modelo (`combinarEstructura`).
- Personalidad (EST-21): `--kt-titulo-espaciado` y `--kt-titulo-mayusculas` dan carácter a los títulos `.kt-display`
  (en la capa `components`, así una clase de Tailwind escrita en el título le gana); `--kt-boton-sombra-hover` y
  `--kt-boton-mover` deciden qué hace el botón al pasar el mouse; `--kt-accent-on-dark` es el acento sobre fondos
  oscuros. Con "reducir movimiento" del sistema, nada se desplaza ni entra animado.
- Diseño de cada modelo: `docs/specs/cambios/2026-12-apariencia-diseno.md`.

## Estructuras

Un **tema** es un `estilo` (cómo se ve) más una `estructura` (cómo se arma cada pieza), los dos en `theme_config.js`:

```js
export const estilo = "moderno";
export const estructura = { navbar: "centrada", footer: "simple", acceso: "partido" };
```

| Pieza | Variantes (la primera, por defecto) |
| --- | --- |
| `navbar` | `clasica`: logo, menú en pastillas y cuenta en una fila. `centrada`: logo al centro y el menú en una segunda fila (en el celular, como la clásica). `linea`: blanca y plana, links de texto con línea debajo. `oscura`: fondo de marca y links claros. |
| `footer` | `completo`: llamado a comprar y cuatro columnas. `simple`: marca, comprar, ayuda y contactos en una franja. `claro`: el simple con fondo claro. |
| `acceso` | `tarjeta`: el formulario en una tarjeta. `partido`: la marca de un lado (foto opcional en `brandConfig.imagenAcceso`) y el formulario del otro. |

- El catálogo es `core/estructuras.js` (lo leen la web, los scripts y los tests). Sin `estructura`, o sin una pieza,
  se usa la por defecto: los proyectos de antes no cambian.
- Al crear un proyecto: `node scripts/nuevo_proyecto.mjs --estructura navbar=centrada,footer=simple` (`--estructuras`
  las lista). Se prueban en la vitrina (`/panel/kit`) sin tocar la configuración.

### Dónde está cada cosa

Todo lo que define el aspecto de la tienda vive en `frontend/src/core/apariencia/`:

```
apariencia/
├── aplicar_apariencia.js     estilo + colores + fuentes del proyecto, al arrancar (lo importa main.jsx)
├── aplicar_estilo.js         pone las variables de un estilo (arranque y vitrina)
├── elegir_variante.js        lee `estructura`, avisa los errores; useVariante(pieza) y probarVariante (vitrina)
├── navbar/   navbar.jsx (elige), use_navbar.js (lógica), navbar_permissions.js, navbar_style.js, piezas/, variantes/
├── footer/   footer.jsx (elige), use_footer.js (datos), piezas/footer_links.jsx, variantes/
└── acceso/   acceso_layout.jsx (elige; lo usan ingreso, registro y recuperar contraseña), variantes/
```

En cada pieza: `variantes/<pieza>_<clave>.jsx` son las formas de armarla y solo dibujan; `piezas/` es lo que
comparten; `use_*.js` es la lógica (menú por rol, sesión, datos del footer). Lo que ninguna variante puede perder
(saltar al contenido, menú del celular) lo pone la pieza que elige.

**Variante nueva:** sumarla en `core/estructuras.js`, crear `variantes/<pieza>_<clave>.jsx` (solo variables del tema:
`--kt-*`, `slate-*`) y agregarla al mapa `VARIANTES` de la pieza. Los tests EST-08 a EST-12 controlan que esté todo.

## Reglas

Tests: `estilos.test.mjs`.

| Código | Regla | Estado |
| --- | --- | --- |
| EST-01 | Los tres estilos definen las mismas variables, y sus tipografías se cargan de Google Fonts. | ✅ |
| EST-02 | Cada estilo cumple contraste WCAG AA: texto blanco sobre botones (también al pasar el mouse), texto secundario y grises de texto chico, 4,5:1; texto principal sobre fondo, 7:1. | ✅ |
| EST-03 | Sin `estilo`, el aspecto es el de siempre (los proyectos actuales no cambian). | ✅ capturas comparadas |
| EST-04 | Un estilo que no existe se avisa en la consola y no rompe la página; `nuevo_proyecto.mjs --estilo` lo rechaza. | ✅ |
| EST-05 | Un estilo nuevo se agrega en `estilos.js` con las mismas variables; el test controla que estén todas y que se lea bien. | ✅ |
| EST-06 | `estructura` elige la variante de `navbar`, `footer` y `acceso`; sin `estructura` o sin una pieza, la por defecto (`clasica`, `completo`, `tarjeta`), que es la de siempre. | ✅ `estilos.test.mjs` |
| EST-07 | Una variante o pieza que no existe se avisa en la consola con las opciones y se usa la por defecto: la página no se rompe. | ✅ `estilos.test.mjs` |
| EST-08 | `core/estructuras.js` es el catálogo; cada variante tiene su componente y su entrada en la pieza que elige, y no hay componentes fuera del catálogo. | ✅ `estilos.test.mjs` |
| EST-09 | Las variantes usan la misma lógica (`use_navbar`, `use_footer`) y no leen la configuración del menú, del footer ni los permisos. | ✅ `estilos.test.mjs` |
| EST-10 | Cada variante funciona en celular y escritorio: sin scroll horizontal, menú del celular operable, "Saltar al contenido", `nav` con nombre, `id="contacto"` y los links que pide la ley en el footer, un solo título en el acceso. | ✅ `estilos.test.mjs` y `kit.spec.js` (3 tamaños) |
| EST-11 | La vitrina del kit prueba cada variante con una vista previa, sin tocar la configuración; al salir vuelve la del proyecto. | ✅ `kit.spec.js` |
| EST-12 | Lo de apariencia vive en `frontend/src/core/apariencia/`; fuera de su pieza nadie importa una variante. | ✅ `estilos.test.mjs` |
| EST-14 | Hay cuatro modelos (`minimalista`, `moderno`, `clasico`, `audaz`); cada uno define todas las variables, las de controles incluidas, y una estructura válida. | ✅ `estilos.test.mjs` |
| EST-15 | Sin modelo, las variables de controles valen lo de siempre (definidas en `index.css`). | ✅ `estilos.test.mjs` y `kit.spec.js` |
| EST-16 | Las piezas del kit toman la forma de esas variables, no de esquinas o bordes escritos a mano. | ✅ `estilos.test.mjs` y `kit.spec.js` (estilos calculados en el navegador) |
| EST-17 | Cada modelo trae su estructura; la `estructura` del proyecto cambia solo las piezas que nombra. | ✅ `estilos.test.mjs` |
| EST-18 | Variantes navbar `linea` y `oscura`, footer `claro`, con las reglas de EST-08 a EST-10. | ✅ `estilos.test.mjs` y `kit.spec.js` |
| EST-19 | En cada modelo, el borde de un campo se distingue de su fondo (3:1) y se leen la navbar oscura (4,5:1) y el footer claro. | ✅ `estilos.test.mjs` |
| EST-20 | La vitrina prueba el modelo completo: controles de toda la página y su navbar, footer y acceso, en los tres tamaños. | ✅ `kit.spec.js` |
| EST-21 | Variables de personalidad (títulos, botón al pasar el mouse, acento sobre oscuro): cada modelo las define y sin modelo valen lo de siempre. | ✅ `estilos.test.mjs` |
| EST-22 | El acento sobre oscuro se lee sobre `--kt-night` (4,5:1) en cada modelo. | ✅ `estilos.test.mjs` |
| EST-23 | Variantes pulidas (navbar `linea` y `centrada`, footer `claro`, acceso `partido`) con las animaciones apagadas si se pide reducir movimiento; las por defecto no cambian. | ✅ `estilos.test.mjs` y `kit.spec.js` |
| EST-24 | El diseño se elige en un solo bloque arriba de `theme_config.js` (`estilo`, `estructura`, `usarMarca`), con las opciones escritas al lado. `usarMarca = false` deja el modelo tal cual, sin los colores (`themeConfig`) ni las tipografías (`brandConfig.fuentes`) de la marca; sin ese valor, la marca va encima, como siempre. | ✅ `estilos.test.mjs` |
| EST-25 | Cada variante del navbar tiene su voz en escritorio (`TONOS_BARRA`) y en el menú del celular (`MOVIL`, en `navbar_style.js`): letra (títulos o texto, mayúsculas, peso), íconos (si se ven, grosor y tamaño) y diseño. La `clasica` se ve como siempre. | ✅ `estilos.test.mjs` y `kit.spec.js` |
| EST-26 | Cada variante del footer tiene su voz (`footer/footer_voces.js`): títulos de columna, letra de los links e íconos. El acceso `partido` muestra, en escritorio, los diferenciales del negocio con sus íconos. El `completo` y la `tarjeta` se ven como siempre. | ✅ `estilos.test.mjs` |
| EST-13 | `nuevo_proyecto.mjs --estructura pieza=variante,…` la escribe en `theme_config.js` y rechaza piezas o variantes que no existen, sin crear nada; `--estructuras` las lista. | ✅ `estilos.test.mjs` |
