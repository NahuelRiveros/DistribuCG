import { useNavbar } from "./use_navbar.js";
import { useVariante } from "../elegir_variante.js";
import { MOVIL } from "./navbar_style.js";
import NavbarMobile from "./piezas/navbar_mobile.jsx";
import NavbarClasica from "./variantes/navbar_clasica.jsx";
import NavbarCentrada from "./variantes/navbar_centrada.jsx";
import NavbarLinea from "./variantes/navbar_linea.jsx";
import NavbarOscura from "./variantes/navbar_oscura.jsx";

// Una entrada por variante de core/estructuras.js (EST-08). Lo que no cambia entre variantes (saltar al contenido y
// el menú del celular) está acá, así ninguna variante lo puede perder (EST-10); el menú del celular toma la voz de la
// variante (MOVIL, EST-25).
const VARIANTES = { clasica: NavbarClasica, centrada: NavbarCentrada, linea: NavbarLinea, oscura: NavbarOscura };

export default function Navbar() {
  const nav = useNavbar();
  const pedida = useVariante("navbar");
  const clave = VARIANTES[pedida] ? pedida : "clasica";
  const Variante = VARIANTES[clave];
  return <>
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-white focus:p-3">Saltar al contenido</a>
    <Variante nav={nav} />
    {nav.menuAbierto && <NavbarMobile config={nav.config} open onNavigate={nav.cerrarMenu} onClose={nav.cerrarMenu} returnTo={nav.returnTo} voz={MOVIL[clave] ?? MOVIL.clasica} />}
  </>;
}
