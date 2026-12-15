# Cambio: el kit ordenado en carpetas por uso

| Estado | Pedido por | Fecha | Spec del módulo |
| --- | --- | --- | --- |
| Hecha | Dueño del proyecto ("ordena mejor estos archivos") | 2026-12-15 | [core/componentes.md](../core/componentes.md) |

## Por qué

`frontend/src/core/controls/ui/` tenía 31 archivos sueltos en una sola carpeta: costaba encontrar una pieza.

## Qué cambia

Las piezas pasan a carpetas por uso: `botones/`, `campos/`, `ventanas/`, `listas/`, `avisos/` y `pantalla/`.
`estilos.js` (clases compartidas de botón, campo y tarjeta) queda en la raíz. Se movieron con `git mv` y se
corrigieron todos los imports del core, del rubro, de los tests, del generador (`scripts/nuevo.mjs`) y las fichas.
No cambia nada de lo que se ve ni de cómo funciona.

| Código | Requisito | Estado |
| --- | --- | --- |
| KIT-08 | En la raíz de `controls/ui/` solo queda `estilos.js`; cada pieza está en la carpeta de su uso y nadie importa la ruta vieja. | ✅ `core_kit.test.mjs` |

Versión 3.0.0 (mayor): otro proyecto que use el core tiene que corregir sus imports (tabla en `CAMBIOS.md`).
