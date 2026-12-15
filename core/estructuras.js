// Estructuras: cómo está armada cada pieza de la tienda. Un proyecto las elige con `estructura` en
// proyecto/config/theme_config.js, junto al `estilo` (core/estilos.js), que decide cómo se ve.
// Spec: docs/specs/core/estilos.md. Cada variante tiene su componente en
// frontend/src/core/apariencia/<pieza>/variantes/<pieza>_<clave>.jsx (EST-08).

export const ESTRUCTURAS = {
  navbar: {
    nombre: "Barra de navegación",
    porDefecto: "clasica",
    variantes: {
      clasica: { nombre: "Clásica", descripcion: "Logo a la izquierda, menú en el medio y la cuenta a la derecha, en una sola fila." },
      centrada: { nombre: "Centrada", descripcion: "Logo al centro y el menú en una segunda fila; en el celular, igual que la clásica." },
      linea: { nombre: "Línea", descripcion: "Plana y blanca: links de texto con una línea debajo del que está activo." },
      oscura: { nombre: "Oscura", descripcion: "Fondo del color de marca y links claros; la cuenta y el carrito en blanco." },
    },
  },
  footer: {
    nombre: "Pie de página",
    porDefecto: "completo",
    variantes: {
      completo: { nombre: "Completo", descripcion: "Llamado a comprar, columnas de marca, compra, ayuda y por qué elegirnos." },
      simple: { nombre: "Simple", descripcion: "Una franja con el logo, los links principales, el contacto y los derechos." },
      claro: { nombre: "Claro", descripcion: "Como el simple, pero con fondo claro y texto oscuro." },
    },
  },
  acceso: {
    nombre: "Ingreso y registro",
    porDefecto: "tarjeta",
    variantes: {
      tarjeta: { nombre: "Tarjeta", descripcion: "El formulario en una tarjeta centrada." },
      partido: { nombre: "Partido", descripcion: "La marca de un lado y el formulario del otro; en el celular, uno arriba del otro." },
    },
  },
};

/**
 * La estructura pedida: la que trae el modelo (`estilo`) y, encima, la del proyecto, que cambia solo las piezas que
 * nombra (EST-17). Una del proyecto que no es un objeto pasa tal cual, para que resolverEstructura la avise.
 */
export function combinarEstructura(delModelo, delProyecto) {
  if (delProyecto == null) return delModelo ?? null;
  if (typeof delProyecto !== "object" || Array.isArray(delProyecto)) return delProyecto;
  return { ...delModelo, ...delProyecto };
}

/**
 * Valida la `estructura` de un proyecto (EST-06, EST-07). Devuelve la variante de cada pieza (la por defecto si falta
 * o no existe) y los avisos para mostrar: una estructura con errores nunca rompe la página.
 */
export function resolverEstructura(estructura) {
  const valores = Object.fromEntries(Object.entries(ESTRUCTURAS).map(([pieza, p]) => [pieza, p.porDefecto]));
  const avisos = [];
  if (estructura == null) return { valores, avisos };
  if (typeof estructura !== "object" || Array.isArray(estructura)) {
    avisos.push(`"estructura" tiene que ser un objeto, por ejemplo { navbar: "centrada" }.`);
    return { valores, avisos };
  }
  for (const [pieza, clave] of Object.entries(estructura)) {
    const definicion = ESTRUCTURAS[pieza];
    if (!definicion) {
      avisos.push(`no existe la pieza "${pieza}" en "estructura". Las que hay: ${Object.keys(ESTRUCTURAS).join(", ")}.`);
    } else if (clave == null) {
      continue;
    } else if (!Object.hasOwn(definicion.variantes, clave)) {
      avisos.push(`no existe la variante "${clave}" de ${pieza}. Las que hay: ${Object.keys(definicion.variantes).join(", ")}. Se usa "${definicion.porDefecto}".`);
    } else {
      valores[pieza] = clave;
    }
  }
  return { valores, avisos };
}
