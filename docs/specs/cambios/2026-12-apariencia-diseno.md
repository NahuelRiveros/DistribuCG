# Cambio: diseño profesional de los cuatro modelos

| Estado | Pedido por | Fecha | Spec del módulo |
| --- | --- | --- | --- |
| Hecha | Dueño del proyecto ("hazlo, utiliza el skill frontend-design") | 2026-12-15 | [core/estilos.md](../core/estilos.md) |

## Por qué

Los cuatro modelos (2.1.0) funcionan, pero se diferencian sobre todo por bordes y esquinas: les falta una idea visual
propia. Minimalista usaba Inter y Audaz usaba Space Grotesk, dos tipografías que se ven en todos lados. Además, los
títulos y los botones no tenían personalidad propia: no cambiaban el espaciado ni reaccionaban al pasar el mouse.
Se rediseñan con el skill `frontend-design`, siguiendo lo que hoy usan las tiendas en línea bien hechas.

## Dirección de cada modelo

| | Minimalista: "galería" | Moderno: "marca joven" | Clásico: "almacén de tradición" | Audaz: "afiche" |
| --- | --- | --- | --- | --- |
| **Tipografía** | Geist (títulos y texto), títulos apretados | Sora (títulos) y Figtree (texto) | Fraunces (serifa con carácter) y Libre Franklin | Archivo Black en mayúsculas y Archivo |
| **Color** | Negro tinta sobre papel cálido, acento verde salvia | Azul eléctrico, acento coral y compra fucsia | Verde botella, dorado y bordó | Negro, blanco y verde lima ácido |
| **Botón al pasar** | Nada se mueve | Se eleva 1 px y la sombra de color crece | Nada se mueve | Se levanta y la sombra dura crece; al hacer clic, se hunde |

## Requisitos

| Código | Requisito | Estado |
| --- | --- | --- |
| EST-21 | Variables nuevas de personalidad: `--kt-titulo-espaciado` y `--kt-titulo-mayusculas` (títulos `.kt-display`), `--kt-boton-sombra-hover` y `--kt-boton-mover` (botón al pasar el mouse) y `--kt-accent-on-dark` (íconos sobre fondo oscuro). Sin modelo valen lo de siempre, y una clase de Tailwind escrita en el título (`tracking-tight`, `uppercase`) le gana a la del modelo. | ✅ |
| EST-22 | Contraste: el acento sobre oscuro se lee sobre `--kt-night` (4,5:1) en cada modelo. | ✅ |
| EST-23 | Variantes pulidas, sin cambiar la lógica ni lo que piden EST-08 a EST-10: navbar `linea` con subrayado animado; `centrada` editorial (logo al centro y links de texto); footer `claro` con un titular grande y link al catálogo; acceso `partido` con textura y entrada animada. Las animaciones respetan "reducir movimiento" del sistema. Las variantes por defecto (`clasica`, `completo`, `tarjeta`) no cambian, así DistribuCG se ve igual. | ✅ |

## Fuera de alcance

- Pantallas del rubro con botones escritos a mano (KIT-05).
- Cambiar la estructura de cada modelo: sigue la de 2.1.0.
