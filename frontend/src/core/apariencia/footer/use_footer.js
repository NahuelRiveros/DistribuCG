import { footer_config } from "../../../proyecto/config/footer_config.js";
import { tiendaActiva } from "../../config/modulos_activos.js";
import { HOME_CONTACTOS } from "../../../proyecto/config/home_config.js";
import { brandConfig } from "../../../proyecto/config/brand_config.js";

// Un placeholder sin completar en home_config.js se ve como "[Tu número acá]"
// — mostrarlo tal cual a un cliente real sería peor que no mostrar nada.
const esPlaceholder = (v) => /^\[.*\]$/.test(String(v ?? "").trim());

/**
 * Los datos que muestran todas las variantes del footer (EST-09), sacados de footer_config.js, home_config.js,
 * brand_config.js y del módulo de tienda activo. Las variantes solo dibujan.
 */
export function useFooter() {
  const { diferenciales, callout, legal } = footer_config;
  return {
    diferenciales: diferenciales.filter((item) => item.habilitado),
    callout,
    legal,
    contactos: HOME_CONTACTOS.filter((c) => !esPlaceholder(c.valor)),
    // Solo tiene sentido en un deploy con la tienda prendida — en un cliente
    // que solo use el panel (sin tienda) estos bloques no deberían aparecer.
    comercioActivo: Boolean(tiendaActiva),
    tienda: tiendaActiva,
    // El texto lo pone el rubro (`tienda.llamado` en su modulo.js): cada negocio promete lo que cumple.
    llamado: tiendaActiva?.llamado ?? { titulo: "¿Ya armaste tu pedido?" },
    marca: {
      nombre: brandConfig.nombre,
      rubro: brandConfig.rubro,
      tagline: brandConfig.tagline,
      // Con "simbolo-y-texto" el logo ya muestra el nombre escrito: el pie no lo repite.
      logoMuestraNombre: brandConfig.logo?.tipo === "simbolo-y-texto",
    },
  };
}
