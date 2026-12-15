// Modelos de apariencia que un proyecto elige con `estilo` en proyecto/config/theme_config.js
// (spec: docs/specs/core/estilos.md). Cada uno es un modelo completo:
// - variables: colores de marca (--kt-*), grises (--color-neutral-*, que usan todos los slate-* y gray-*),
//   esquinas (--radius-*), sombras (--shadow-*), tipografías y la forma de los controles del kit
//   (--kt-boton-*, --kt-campo-*, --kt-tarjeta-*; EST-15);
// - estructura: qué variante de navbar, footer y acceso usa (core/estructuras.js; EST-17).
// Los colores propios del proyecto (themeConfig) y su `estructura` se aplican encima.
// Toman principios de sistemas de diseño públicos (contraste, espacio, jerarquía), no la marca de nadie:
// tipografías libres de Google Fonts y colores propios.

/** Escalas de grises de Tailwind (50 → 950). */
const GRISES = {
  neutros: ["#fafafa", "#f5f5f5", "#e5e5e5", "#d4d4d4", "#a3a3a3", "#737373", "#525252", "#404040", "#262626", "#171717", "#0a0a0a"],
  frios: ["#f8fafc", "#f1f5f9", "#e2e8f0", "#cbd5e1", "#94a3b8", "#64748b", "#475569", "#334155", "#1e293b", "#0f172a", "#020617"],
  calidos: ["#fafaf9", "#f5f5f4", "#e7e5e4", "#d6d3d1", "#a8a29e", "#78716c", "#57534e", "#44403c", "#292524", "#1c1917", "#0c0a09"],
};
const PASOS_GRIS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const grises = (escala) => Object.fromEntries(PASOS_GRIS.map((paso, i) => [`--color-neutral-${paso}`, GRISES[escala][i]]));
/** Forma de botones, campos y tarjetas (EST-15) y personalidad de títulos y botones (EST-21). Los valores de siempre
 * están en frontend/src/index.css. */
const controles = ({ boton, pestana, campo, tarjeta, titulo = {} }) => ({
  "--kt-boton-radio": boton.radio, "--kt-boton-peso": boton.peso, "--kt-boton-mayusculas": boton.mayusculas ?? "none",
  "--kt-boton-versalitas": boton.versalitas ?? "normal", "--kt-boton-espaciado": boton.espaciado ?? "normal", "--kt-boton-sombra": boton.sombra ?? "0 0 #0000",
  "--kt-boton-sombra-hover": boton.sombraHover ?? boton.sombra ?? "0 0 #0000", "--kt-boton-mover": boton.mover ?? "0 0",
  "--kt-pestana-radio": pestana,
  "--kt-campo-radio": campo.radio, "--kt-campo-borde": campo.borde, "--kt-campo-borde-color": campo.color, "--kt-campo-fondo": campo.fondo,
  "--kt-tarjeta-radio": tarjeta.radio, "--kt-tarjeta-borde": tarjeta.borde, "--kt-tarjeta-borde-color": tarjeta.color, "--kt-tarjeta-sombra": tarjeta.sombra ?? "0 0 #0000",
  "--kt-titulo-espaciado": titulo.espaciado ?? "normal", "--kt-titulo-mayusculas": titulo.mayusculas ?? "none",
});
const esquinas = ([lg, xl, xl2, xl3]) => ({ "--radius-lg": lg, "--radius-xl": xl, "--radius-2xl": xl2, "--radius-3xl": xl3 });

// Diseño (spec: docs/specs/cambios/2026-12-apariencia-diseno.md): cada modelo tiene una idea propia, no solo otras
// esquinas. Galería (minimalista), marca joven (moderno), almacén de tradición (clásico) y afiche (audaz).
export const ESTILOS = {
  minimalista: {
    nombre: "Minimalista",
    descripcion: "Galería: tinta negra sobre papel cálido, mucho aire y un acento verde salvia. Títulos apretados, campos de una sola línea y nada que se mueva de más.",
    estructura: { navbar: "linea", footer: "claro", acceso: "tarjeta" },
    fuentes: { display: "'Geist', sans-serif", body: "'Geist', sans-serif" },
    google: "family=Geist:wght@400..800",
    variables: {
      "--kt-teal-900": "#0c0c0b", "--kt-teal-700": "#1a1a18", "--kt-teal-500": "#57534e", "--kt-petrol": "#3a3935", "--kt-night": "#151514",
      "--kt-turquoise": "#5f7f69", "--kt-turquoise-soft": "#f0f3ef", "--kt-turquoise-border": "#cfdacf", "--kt-accent-on-dark": "#a9c2b0",
      "--kt-bg": "#ffffff", "--kt-bg-soft": "#f7f5f1", "--kt-ink": "#151514", "--kt-ink-soft": "#57534e", "--kt-ink-mute": "#a8a29e", "--kt-border": "#e7e4de",
      "--kt-accent-comercial": "#1a1a18", "--kt-accent-comercial-hover": "#3a3935", "--kt-accent-comercial-soft": "#f3f1ec",
      ...grises("calidos"), ...esquinas(["0.25rem", "0.375rem", "0.5rem", "0.75rem"]),
      "--shadow-sm": "0 1px 2px rgb(21 21 20 / 0.04)", "--shadow-lg": "0 8px 24px -12px rgb(21 21 20 / 0.12)",
      "--font-sans": "'Geist', ui-sans-serif, system-ui, sans-serif",
      ...controles({
        boton: { radio: "0.25rem", peso: "500", espaciado: "0.01em" },
        pestana: "0.25rem",
        campo: { radio: "0", borde: "0 0 1px 0", color: "#78716c", fondo: "#ffffff" },
        tarjeta: { radio: "0.375rem", borde: "1px", color: "#e7e4de" },
        titulo: { espaciado: "-0.035em" },
      }),
    },
  },
  moderno: {
    nombre: "Moderno",
    descripcion: "Marca joven: azul eléctrico con acento coral, botones en píldora que se elevan al pasar el mouse, campos rellenos y tarjetas flotantes.",
    estructura: { navbar: "clasica", footer: "completo", acceso: "partido" },
    fuentes: { display: "'Sora', sans-serif", body: "'Figtree', sans-serif" },
    google: "family=Sora:wght@500..800&family=Figtree:wght@400..800",
    variables: {
      "--kt-teal-900": "#0b1a66", "--kt-teal-700": "#2540e8", "--kt-teal-500": "#6d82f5", "--kt-petrol": "#1b30c4", "--kt-night": "#0a0f2e",
      "--kt-turquoise": "#ff6a3d", "--kt-turquoise-soft": "#fff3ee", "--kt-turquoise-border": "#ffd2c2", "--kt-accent-on-dark": "#ff9a7a",
      "--kt-bg": "#ffffff", "--kt-bg-soft": "#f5f7fc", "--kt-ink": "#0b1026", "--kt-ink-soft": "#475569", "--kt-ink-mute": "#94a3b8", "--kt-border": "#e3e8f2",
      "--kt-accent-comercial": "#d1145a", "--kt-accent-comercial-hover": "#a80f48", "--kt-accent-comercial-soft": "#fdf0f5",
      ...grises("frios"), ...esquinas(["0.75rem", "1rem", "1.5rem", "2rem"]),
      "--shadow-sm": "0 1px 3px rgb(11 16 38 / 0.08)", "--shadow-lg": "0 16px 40px -16px rgb(37 64 232 / 0.3)",
      "--font-sans": "'Figtree', ui-sans-serif, system-ui, sans-serif",
      ...controles({
        boton: { radio: "9999px", peso: "700", sombra: "0 8px 20px -10px rgb(37 64 232 / 0.6)", sombraHover: "0 14px 28px -12px rgb(37 64 232 / 0.65)", mover: "0 -1px" },
        pestana: "9999px",
        campo: { radio: "0.875rem 0.875rem 0 0", borde: "0 0 2px 0", color: "#64748b", fondo: "#f1f4fa" },
        tarjeta: { radio: "1.5rem", borde: "0", color: "#e3e8f2", sombra: "0 1px 2px rgb(11 16 38 / 0.04), 0 12px 32px -14px rgb(11 16 38 / 0.18)" },
        titulo: { espaciado: "-0.025em" },
      }),
    },
  },
  clasico: {
    nombre: "Clásico",
    descripcion: "Almacén de tradición: títulos en serifa con carácter, verde botella, dorado y bordó sobre crema, bordes finos y botones en versalitas.",
    estructura: { navbar: "centrada", footer: "simple", acceso: "tarjeta" },
    fuentes: { display: "'Fraunces', serif", body: "'Libre Franklin', sans-serif" },
    google: "family=Fraunces:opsz,wght@9..144,500..800&family=Libre+Franklin:wght@400..700",
    variables: {
      "--kt-teal-900": "#14281d", "--kt-teal-700": "#1f3d2b", "--kt-teal-500": "#5b7d68", "--kt-petrol": "#2b5039", "--kt-night": "#14281d",
      "--kt-turquoise": "#b08a3e", "--kt-turquoise-soft": "#faf5ea", "--kt-turquoise-border": "#e6d8b8", "--kt-accent-on-dark": "#d9b96f",
      "--kt-bg": "#fffdf8", "--kt-bg-soft": "#f6f1e7", "--kt-ink": "#24211c", "--kt-ink-soft": "#5a5248", "--kt-ink-mute": "#a39a8f", "--kt-border": "#e5ddcf",
      "--kt-accent-comercial": "#7a2430", "--kt-accent-comercial-hover": "#5c1b24", "--kt-accent-comercial-soft": "#f8eeee",
      ...grises("calidos"), ...esquinas(["0.125rem", "0.25rem", "0.375rem", "0.5rem"]),
      "--shadow-sm": "0 1px 2px rgb(36 33 28 / 0.06)", "--shadow-lg": "0 8px 20px -10px rgb(36 33 28 / 0.14)",
      "--font-sans": "'Libre Franklin', ui-sans-serif, system-ui, sans-serif",
      ...controles({
        boton: { radio: "0.125rem", peso: "600", versalitas: "small-caps", espaciado: "0.05em" },
        pestana: "0.125rem",
        campo: { radio: "0.125rem", borde: "1px", color: "#78716c", fondo: "#fffdf8" },
        tarjeta: { radio: "0.25rem", borde: "1px", color: "#e5ddcf" },
        titulo: { espaciado: "-0.01em" },
      }),
    },
  },
  audaz: {
    nombre: "Audaz",
    descripcion: "Afiche: títulos enormes en mayúsculas, negro y blanco con un verde lima ácido, bordes gruesos y sombras duras. Los botones se hunden al hacer clic.",
    estructura: { navbar: "oscura", footer: "completo", acceso: "partido" },
    fuentes: { display: "'Archivo Black', sans-serif", body: "'Archivo', sans-serif" },
    google: "family=Archivo+Black&family=Archivo:wght@400..700",
    variables: {
      "--kt-teal-900": "#0a0a0a", "--kt-teal-700": "#111111", "--kt-teal-500": "#52525b", "--kt-petrol": "#2b2b2b", "--kt-night": "#0a0a0a",
      "--kt-turquoise": "#c6f432", "--kt-turquoise-soft": "#f6fddf", "--kt-turquoise-border": "#b8e62a", "--kt-accent-on-dark": "#d4ff3a",
      "--kt-bg": "#ffffff", "--kt-bg-soft": "#f4f4f0", "--kt-ink": "#0a0a0a", "--kt-ink-soft": "#404040", "--kt-ink-mute": "#737373", "--kt-border": "#d4d4d4",
      "--kt-accent-comercial": "#c2410c", "--kt-accent-comercial-hover": "#9a3412", "--kt-accent-comercial-soft": "#fff7ed",
      ...grises("neutros"), ...esquinas(["0", "0.125rem", "0.25rem", "0.25rem"]),
      "--shadow-sm": "2px 2px 0 rgb(10 10 10 / 0.9)", "--shadow-lg": "5px 5px 0 rgb(10 10 10 / 0.9)",
      "--font-sans": "'Archivo', ui-sans-serif, system-ui, sans-serif",
      ...controles({
        boton: { radio: "0", peso: "700", mayusculas: "uppercase", espaciado: "0.06em",
          sombra: "inset 0 0 0 2px #0a0a0a, 3px 3px 0 #0a0a0a", sombraHover: "inset 0 0 0 2px #0a0a0a, 5px 5px 0 #0a0a0a", mover: "-2px -2px" },
        pestana: "0",
        campo: { radio: "0", borde: "2px", color: "#0a0a0a", fondo: "#ffffff" },
        tarjeta: { radio: "0", borde: "2px", color: "#0a0a0a", sombra: "5px 5px 0 #0a0a0a" },
        titulo: { espaciado: "-0.01em", mayusculas: "uppercase" },
      }),
    },
  },
};

/** Las variables que todo estilo define (lo controla tests/estilos.test.mjs). */
export const VARIABLES_DE_ESTILO = Object.keys(ESTILOS.minimalista.variables);
