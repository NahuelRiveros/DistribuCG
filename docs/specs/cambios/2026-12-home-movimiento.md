# Cambio: inicio de la tienda "góndola"

| Estado | Pedido por | Fecha | Spec del módulo |
| --- | --- | --- | --- |
| Hecha | Dueño del proyecto (eligió la propuesta C "Góndola", con el camión en carrusel: "que el autito no vuelva") | 2026-12-29 | [distribuidora-pedidos.md](../../distribuidora-pedidos.md) |

## Por qué

El inicio es la cara de la distribuidora para la propaganda. Se pidió un inicio moderno y dinámico que se va
animando al bajar. Es del rubro (`modules/eccomerce_distribuidora/home/`): no cambia el inicio de otros proyectos
del core. Reemplaza a la propuesta B ("depósito en movimiento"), que no llegó a publicarse.

## Qué cambia

De arriba hacia abajo:

- **Portada en mosaico**: los recuadros entran uno detrás de otro al abrir. El azul lleva el título, el buscador y
  el catálogo; el rojo es el recuadro de promociones (CAT-61: hasta 3 productos con foto, y "Explorar ofertas" o
  "Explorar productos"); el blanco muestra un camión de reparto en carrusel, que cruza siempre hacia adelante y
  nunca vuelve (`HOME_TIENDA.caminoEtiqueta` y `caminoTitulo`); y abajo los diferenciales de `HOME_VALOR` con su
  ícono y su texto. En celular los recuadros van uno debajo del otro; en tablet, de a dos.
- **Góndola**: hasta ocho familias y "Ver todo" en una fila que entra desde la derecha al bajar y después se desliza
  con el dedo, el mouse o el teclado; debajo, las palabras de `HOME_TIENDA.palabras` corren al revés.
- **Frase que se pinta** (`HOME_TIENDA.relato`) al pasar por la pantalla.
- El carrusel de ofertas y las filas por familia (CAT-61), como estaban.
- **Cierre** azul con el catálogo y el WhatsApp, solo si está cargado.

La tarjeta de producto del kit (`core/controls/catalog/product_card.jsx`, la que usan la home y el catálogo) toma
la forma de la vitrina con cualquier estilo: esquinas grandes, borde fino y sombra suave al pasar; la foto en un
marco interno con la oferta y el "Sin stock" encima; marca, nombre, presentación y stock; y abajo el precio (en rojo
si está en oferta) con un botón redondo para agregar, o una flecha cuando hay que elegir la presentación. El botón
lleva su nombre en `aria-label` ("Agregar", "Agregando…", "Sin stock"). Es un cambio del core: llega a CoreSistem
con `core_subir`.

Los datos, las consultas, los estados de carga, error y vacío, y los nombres que usan las pruebas no cambian.

| Código | Requisito | Estado |
| --- | --- | --- |
| HOM-01 | Las animaciones del inicio son de CSS (`home.css`): las atadas al scroll usan `animation-timeline` y solo corren si el navegador lo admite; con el movimiento reducido no corre ninguna (tampoco el carrusel del camión). En los dos casos cada elemento se ve completo y quieto. | ✅ `storefront.spec.js` ("home góndola") |
| HOM-02 | El cierre ofrece el WhatsApp solo si en `home_config.js` tiene un dato real (los `[…]` se descartan, como en el pie). | ✅ `storefront.spec.js` ("home góndola") |
