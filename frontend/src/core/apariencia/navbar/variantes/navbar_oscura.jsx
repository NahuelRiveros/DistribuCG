import NavbarDesktop from "../piezas/navbar_desktop.jsx";
import NavbarMarca from "../piezas/navbar_marca.jsx";
import NavbarAcciones from "../piezas/navbar_acciones.jsx";
import { TONOS_BARRA } from "../navbar_style.js";

/** Oscura: fondo del color de marca (--kt-night), links claros y una línea de acento abajo. */
export default function NavbarOscura({ nav }) {
  return (
    <header className="sticky top-0 z-30 bg-(--kt-night) text-white shadow-lg shadow-black/10">
      <nav aria-label="Navegación principal" className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6 lg:h-[84px] lg:px-8">
        <NavbarMarca brand={nav.config.brand} clara />
        <NavbarDesktop config={nav.config} tono={TONOS_BARRA.oscura} />
        <NavbarAcciones nav={nav} oscura />
      </nav>
      <div className="h-1 bg-(--kt-turquoise)" aria-hidden="true" />
    </header>
  );
}
