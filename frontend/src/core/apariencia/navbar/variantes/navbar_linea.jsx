import NavbarDesktop from "../piezas/navbar_desktop.jsx";
import NavbarMarca from "../piezas/navbar_marca.jsx";
import NavbarAcciones from "../piezas/navbar_acciones.jsx";
import { TONOS_BARRA } from "../navbar_style.js";

/**
 * Línea: barra plana y translúcida, sin sombra; los links son texto y una línea fina crece debajo al pasar el mouse
 * (la del activo queda fija).
 */
export default function NavbarLinea({ nav }) {
  return (
    <header className="sticky top-0 z-30 border-b border-(--kt-border) bg-(--kt-bg)/90 backdrop-blur-md">
      <nav aria-label="Navegación principal" className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6 lg:h-20 lg:px-8">
        <NavbarMarca brand={nav.config.brand} />
        <NavbarDesktop config={nav.config} tono={TONOS_BARRA.linea} />
        <NavbarAcciones nav={nav} />
      </nav>
    </header>
  );
}
