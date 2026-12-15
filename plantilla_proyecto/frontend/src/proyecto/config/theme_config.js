// Modelo de apariencia: "minimalista", "moderno", "clasico" o "audaz" (ver docs/specs/core/estilos.md). Cambia
// colores, tipografías, la forma de botones, campos y tarjetas, y trae su navbar, footer y acceso.
// null = el aspecto de siempre del core.
export const estilo = null;

// Para cambiar solo una pieza del modelo (ver core/estructuras.js): navbar "clasica" | "centrada" | "linea" | "oscura",
// footer "completo" | "simple" | "claro", acceso (ingreso y registro) "tarjeta" | "partido".
// null, o una pieza sin poner = la del modelo (o la de siempre). Ejemplo: { footer: "simple" }.
export const estructura = null;

// true = los colores de themeConfig (abajo) y las tipografías de brandConfig.fuentes encima del modelo;
// false = el modelo tal cual, con sus colores y tipografías.
export const usarMarca = true;

// Colores propios del cliente: se aplican encima del estilo (mismos nombres que en src/index.css).
// Vacío = los del estilo. Ejemplo: { "--kt-teal-700": "#0E2B4D", "--kt-accent-comercial": "#C2410C" }.
export const themeConfig = {};
