import { brandConfig } from "../../../proyecto/config/brand_config.js";
import { useVariante } from "../elegir_variante.js";
import AccesoTarjeta from "./variantes/acceso_tarjeta.jsx";
import AccesoPartido from "./variantes/acceso_partido.jsx";

// Marco de ingreso, registro y recuperar contraseña. Una entrada por variante de core/estructuras.js (EST-08); las
// páginas pasan título, subtítulo y su formulario, y la variante decide cómo se arma.
const VARIANTES = { tarjeta: AccesoTarjeta, partido: AccesoPartido };
const MARCA = { nombre: brandConfig.nombre, tagline: brandConfig.tagline, imagen: brandConfig.imagenAcceso };

/** `muestra`: para la vitrina del kit, donde el título no puede ser el h1 de la página. */
export default function AuthLayout({ title, subtitle, children, muestra = false }) {
  const Variante = VARIANTES[useVariante("acceso")] ?? AccesoTarjeta;
  return <Variante title={title} subtitle={subtitle} marca={MARCA} Titulo={muestra ? "h2" : "h1"}>{children}</Variante>;
}
