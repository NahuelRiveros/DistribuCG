// La voz de cada variante (EST-26): letra de los títulos de columna y de los links, e íconos (si se ven, grosor y
// tamaño). Una entrada por variante de core/estructuras.js. Las usa piezas/footer_links.jsx.
export const VOCES_FOOTER = {
  completo: {
    titulo: "text-[11px] font-bold uppercase tracking-[0.15em]", link: "text-sm",
    icono: { ver: true, trazo: 2, tamano: 15 },
  },
  // Simple: una franja limpia, solo texto; los títulos con la letra de títulos, sin mayúsculas.
  simple: {
    titulo: "kt-display text-sm font-bold", link: "text-sm font-medium",
    icono: { ver: false, trazo: 2, tamano: 14 },
  },
  // Claro: editorial, títulos más grandes con la letra de títulos e íconos finos.
  claro: {
    titulo: "kt-display text-base font-semibold tracking-tight", link: "text-[15px]",
    icono: { ver: true, trazo: 1.4, tamano: 16 },
  },
};
