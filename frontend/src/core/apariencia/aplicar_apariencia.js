import { brandConfig } from "../../proyecto/config/brand_config.js";
import * as tema from "../../proyecto/config/theme_config.js";
import { ESTILOS } from "../../../../core/estilos.js";
import { aplicarEstilo } from "./aplicar_estilo.js";

// Orden: el estilo elegido (si hay), después los colores propios del proyecto y sus fuentes. Sin `estilo`
// en theme_config.js (los proyectos de antes), queda todo como siempre. `usarMarca = false` deja el modelo tal cual,
// sin los colores ni las tipografías de la marca (EST-24); sin ese valor, la marca va encima, como siempre.
const raiz = document.documentElement;
if (tema.estilo && !aplicarEstilo(tema.estilo, raiz)) console.error(`theme_config.js: no existe el estilo "${tema.estilo}". Los que hay: ${Object.keys(ESTILOS).join(", ")}.`);
const marca = tema.usarMarca !== false;
for (const [name, value] of Object.entries(marca ? tema.themeConfig ?? {} : {})) raiz.style.setProperty(name, value);
if (marca && brandConfig.fuentes?.display) raiz.style.setProperty("--kt-font-display", brandConfig.fuentes.display);
if (marca && brandConfig.fuentes?.body) raiz.style.setProperty("--kt-font-body", brandConfig.fuentes.body);
