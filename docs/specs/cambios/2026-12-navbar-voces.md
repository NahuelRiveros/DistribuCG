# Cambio: navbar, footer y acceso con su voz (letra, íconos y diseño)

| Estado | Pedido por | Fecha | Spec del módulo |
| --- | --- | --- | --- |
| Hecha | Dueño del proyecto ("que cambie también tipo de fuente, íconos y diseño del navbar… solo el navbar, en escritorio y celular") | 2026-12-15 | [core/estilos.md](../core/estilos.md) |

## Por qué

Las variantes del navbar cambiaban la disposición, pero los links tenían siempre la misma letra y los mismos íconos, y
el menú del celular era igual en todas. El panel de administración queda afuera: el pedido es solo el navbar de la
tienda.

## Qué cambia

| Variante | Escritorio | Celular |
| --- | --- | --- |
| `clasica` | Como siempre: pastillas, letra de texto, íconos medianos | Como siempre |
| `centrada` | Editorial: MAYÚSCULAS chicas y espaciadas, sin íconos, subrayado animado | Links grandes con la letra de títulos, separados por líneas finas, sin íconos |
| `linea` | Letra de texto liviana, íconos finos (trazo 1.4), subrayado animado | Lista blanca, íconos finos y una barra a la izquierda en el activo |
| `oscura` | Letra de títulos en negrita, íconos gruesos (trazo 2.4) y el activo en una pastilla blanca | Letra de títulos en mayúsculas, íconos gruesos y el activo con el fondo de la marca |

La letra sale de las tipografías del modelo (títulos o texto), así que la voz combina con cualquier `estilo`.

| Código | Requisito | Estado |
| --- | --- | --- |
| EST-25 | Cada variante del navbar tiene su voz en escritorio (`TONOS_BARRA`) y en el celular (`MOVIL`), en `apariencia/navbar/navbar_style.js`: letra, íconos (si se ven, grosor y tamaño) y diseño. La lógica (permisos, desplegables, menú) sigue siendo una sola. La `clasica` se ve como siempre. | ✅ `estilos.test.mjs` y `kit.spec.js` |

## Footer y acceso (pedido después: "también haz lo mismo con el footer y acceso")

| Variante | Voz |
| --- | --- |
| footer `completo` | Como siempre |
| footer `simple` | Solo texto: títulos con la letra de títulos, links sin íconos (los contactos sí llevan, porque el ícono dice qué es cada dato) |
| footer `claro` | Editorial: títulos de columna grandes con la letra de títulos, íconos finos |
| acceso `tarjeta` | Como siempre |
| acceso `partido` | En escritorio, junto a la marca, los diferenciales del negocio (los del footer, hasta tres) con sus íconos en un aro fino; título del formulario más grande |

| Código | Requisito | Estado |
| --- | --- | --- |
| EST-26 | Cada footer tiene su voz en `footer/footer_voces.js`; el acceso partido recibe los diferenciales del selector (las variantes siguen sin leer la configuración, EST-09). | ✅ `estilos.test.mjs` |
