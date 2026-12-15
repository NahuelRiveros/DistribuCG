# Cambio: cuatro modelos completos de apariencia

| Estado | Pedido por | Fecha | Spec del módulo |
| --- | --- | --- | --- |
| Hecha | Dueño del proyecto | 2026-12-14 (aprobada y hecha el mismo día) | [core/estilos.md](../core/estilos.md) |

## Por qué

Hoy hay dos elecciones separadas:

- **`estilo`** (`minimalista`, `moderno`, `clasico`): cambia colores, tipografías, esquinas y sombras.
- **`estructura`**: cambia cómo se arman el navbar, el footer y el acceso.

Pero un botón, un campo de texto o una tarjeta tienen la misma forma en los tres estilos: solo cambia el color. Y el
navbar o el footer de un estilo no combinan solos con su aspecto. Se quieren **cuatro modelos completos**, y que cada
uno, con una sola línea, defina todo: navbar, footer, acceso, botones, campos, formularios y tarjetas.

## Idea

El `estilo` pasa a ser un **modelo completo**. Cada modelo de `core/estilos.js` define:

1. sus variables de color, tipografía, esquinas y sombras (como hoy);
2. **la forma de los controles**, con variables nuevas (botones, campos, tarjetas);
3. **su estructura por defecto**: qué variante de navbar, footer y acceso usa.

```js
export const estilo = "moderno";                     // trae todo: colores, controles, navbar, footer y acceso
export const estructura = { footer: "completo" };    // opcional: cambia solo una pieza del modelo
export const themeConfig = { … };                    // opcional: los colores del cliente, encima de todo
```

Sin `estilo` todo queda como hoy: la forma actual de los controles y las variantes `clasica`, `completo` y `tarjeta`.

## Los cuatro modelos 

| | Minimalista | Moderno | Clásico | Audaz (nuevo) |
| --- | --- | --- | --- | --- |
| **Idea** | Blanco y negro, mucho aire | Color vivo, suave y redondeado | Serio y sobrio, con serifa | Contraste fuerte, bordes marcados |
| **Botones** | Rectos (6 px), peso medio, sin sombra | Píldora, negrita, sombra de color | Esquina chica (4 px), versalitas con espaciado | Rectos, borde de 2 px, mayúsculas, sombra dura |
| **Campos** | Solo una línea abajo | Rellenos de gris claro, sin borde, muy redondeados | Borde fino, esquina chica | Borde de 2 px, rectos |
| **Tarjetas** | Borde fino, sin sombra | Sin borde, sombra suave, muy redondeadas | Borde fino color crema | Borde de 2 px y sombra dura desplazada |
| **Navbar** | `linea` (nueva): links de texto subrayados al pasar el mouse | `clasica` (la de pastillas) | `centrada` | `oscura` (nueva): fondo del color de marca |
| **Footer** | `claro` (nuevo): fondo claro, una franja | `completo` | `simple` | `completo` |
| **Acceso** | `tarjeta` | `partido` | `tarjeta` | `partido` |

Así quedan 4 variantes de navbar, 3 de footer y 2 de acceso, todas combinables entre sí con `estructura`.

## Requisitos

Siguen la numeración de `EST` (hoy llega a EST-13).

| Código | Requisito | Estado |
| --- | --- | --- |
| EST-14 | Hay cuatro modelos (`minimalista`, `moderno`, `clasico`, `audaz`), y cada uno define todas las variables, incluidas las de controles. | ✅ |
| EST-15 | Variables de controles: botón (`--kt-boton-radio`, `-peso`, `-mayusculas`, `-espaciado`, `-sombra`), campo (`--kt-campo-radio`, `-borde` (grosor por lado, así "solo la línea de abajo" es `0 0 1px 0`), `-fondo`) y tarjeta (`--kt-tarjeta-radio`, `-borde`, `-sombra`). Sin `estilo`, valen lo de hoy, así nada cambia. | ✅ |
| EST-16 | Las piezas del kit las usan: `ActionButton` y `claseBoton`; `InputField`, `SelectField`, `TextareaField`, `ComboboxField`, `SearchField`, `QuantityInput` y `CAMPO`; `Tarjeta`, `Modal`, `Pestanas` y `SelectorOpciones`. Un test controla que no tengan esquinas ni bordes escritos a mano. | ✅ |
| EST-17 | Cada modelo trae su estructura por defecto; `estructura` del proyecto cambia solo las piezas que nombra. Orden: lo de siempre → el modelo → `estructura` → `themeConfig` y fuentes. | ✅ |
| EST-18 | Variantes nuevas: navbar `linea` y `oscura`, footer `claro`, con las mismas reglas de EST-08 a EST-10 (misma lógica, celular, accesibilidad). | ✅ |
| EST-19 | Contraste: cada modelo cumple EST-02, también en las variantes nuevas (navbar oscura, footer claro) y en los campos rellenos o con solo una línea, cuyo borde o fondo tiene que distinguirse del fondo (3:1, WCAG 1.4.11). | ✅ |
| EST-20 | La vitrina del kit muestra el modelo completo al elegirlo: controles, navbar, footer y acceso a la vez, en los tres tamaños de pantalla. | ✅ |

**Fuera de alcance:** las pantallas del rubro que tienen botones o campos escritos a mano (unos 30 archivos
con `<button>` y clases propias). Esas toman colores, tipografía y esquinas del modelo, pero no la forma de los
botones o campos. Pasarlas al kit es otro cambio (ya anotado como KIT-05).

## Diseño

- **API y base de datos:** sin cambios.
- **`core/estilos.js`:** cada modelo suma `controles: { … }` (las variables de EST-15) y `estructura: { navbar,
  footer, acceso }`. `VARIABLES_DE_ESTILO` incluye las nuevas, así el test controla que estén todas.
- **`index.css`:** los valores de hoy de las variables nuevas en `:root` (EST-15: sin estilo, nada cambia).
- **Kit (`controls/ui/`):** las clases pasan de `rounded-xl` a `rounded-(--kt-boton-radio)`, `[border-width:var(--kt-campo-borde)]`,
  etc. Se toca la clase base de cada pieza, no cada pantalla.
- **`elegir_variante.js`:** la estructura del modelo va antes que la del proyecto (EST-17); la vitrina, al probar un
  modelo, prueba también su estructura.
- **Variantes nuevas** en `apariencia/navbar/variantes/` y `apariencia/footer/variantes/`, con el catálogo en
  `core/estructuras.js`.
- **DistribuCG** no tiene `estilo`: se sigue viendo igual. Para cambiar de modelo, una línea en `theme_config.js`.
- **Versión del core:** menor (`2.1.0`), porque agrega y un proyecto no tiene que tocar nada.

## Tareas

Notas al hacerlo: las variables de controles van dentro de `variables` de cada modelo (así `aplicarEstilo` no cambió);
`combinarEstructura` (`core/estructuras.js`) une la estructura del modelo con la del proyecto; el footer elige su
tono con `TonoFooter` y el navbar con `TONOS_BARRA`; en la navbar oscura los extras del rubro (carrito) se ven en
blanco cambiando `--kt-ink` solo ahí. En el modelo clásico, `small-caps` en vez de `all-small-caps`, que quedaba muy
chico. Las capturas de referencia "sin estilo" se reemplazaron por medir en el navegador que botones y campos
conservan su forma de siempre (EST-15). Las reglas pasaron a [core/estilos.md](../core/estilos.md).

1. [x] Tests de EST-14 a EST-19 (fallan al principio) y capturas de referencia sin estilo.
2. [x] Variables de controles en `index.css` y en los cuatro modelos; el modelo `audaz`.
3. [x] Kit: botones, campos, tarjetas, modal, pestañas y selector usan las variables (EST-16). Capturas sin estilo iguales.
4. [x] Estructura por modelo (EST-17) y variantes `linea`, `oscura` y `claro` (EST-18).
5. [x] Vitrina: el modelo completo junto (EST-20) y su prueba en `kit.spec.js`.
6. [x] `node scripts/verificar.mjs --completo` en verde; reglas a `core/estilos.md`; `2.1.0` en `CAMBIOS.md`.

## Preguntas abiertas

1. ❓ **Los cuatro modelos.** ¿Te sirven los de la tabla (minimalista, moderno, clásico y uno nuevo "audaz")? Se puede
   cambiar el cuarto por otro, por ejemplo "cálido" (tonos tierra, redondeado y amable) o "elegante" (oscuro con
   dorado). También se puede cambiar qué navbar, footer o acceso usa cada uno.
   **Respuesta:** se acepta la propuesta (2026-12-14).
2. ❓ **Pantallas del rubro con botones propios.** Propuesta: fuera de este cambio. Ya toman colores, tipografía y
   esquinas; pasarlas al kit va en otro cambio, para no mezclar un rediseño con tocar el negocio.
   **Respuesta:** se acepta la propuesta (2026-12-14).
3. ❓ **¿El panel de gestión también?** Los controles del kit son los mismos en la tienda y el panel, así que el
   panel tomaría la forma de botones y campos del modelo. Propuesta: sí, es lo coherente. Lo que no cambia es su
   marco (menú lateral).
   **Respuesta:** se acepta la propuesta (2026-12-14).

## Riesgos

- **Pantallas existentes:** cambiar las clases base del kit afecta todas las pantallas que lo usan. Por eso los
  valores por defecto reproducen lo de hoy y se comparan capturas antes y después sin estilo.
- **Campos "solo línea" o rellenos:** son más difíciles de ver. Por eso EST-19 pide contraste 3:1 del borde o del
  fondo, y el foco siempre visible.
- **Mezcla con pantallas a mano:** con un modelo elegido, un botón del kit y uno escrito a mano pueden verse
  distintos en la misma pantalla, hasta que se haga el cambio de KIT-05.
