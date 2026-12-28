import NavbarDesktop from "../piezas/navbar_desktop.jsx";
import NavbarMarca from "../piezas/navbar_marca.jsx";
import NavbarAcciones from "../piezas/navbar_acciones.jsx";
import { TONOS_BARRA } from "../navbar_style.js";

/**
 * Centrada (editorial): en escritorio, el logo al centro con la cuenta a la derecha y, en una segunda fila entre dos
 * líneas finas, el menú como en una revista: solo texto en mayúsculas chicas y espaciadas, sin íconos. En el celular se ve igual que la clásica (logo a la izquierda y menú en
 * el botón), porque centrar ahí le quita lugar al botón.
 */
export default function NavbarCentrada({ nav }) {
  return (
    <header className="sticky top-0 z-30 border-b border-(--kt-border) bg-(--kt-bg)/95 backdrop-blur-md">
      <nav aria-label="Navegación principal" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] items-center justify-between gap-3 sm:gap-6 lg:grid lg:h-[84px] lg:grid-cols-[1fr_auto_1fr]">
          <div className="hidden lg:block" aria-hidden="true" />
          <NavbarMarca brand={nav.config.brand} />
          <div className="flex justify-end"><NavbarAcciones nav={nav} /></div>
        </div>
        <div className="hidden justify-center border-t border-(--kt-border) lg:flex">
          <NavbarDesktop config={nav.config} tono={TONOS_BARRA.editorial} />
        </div>
      </nav>
    </header>
  );
}
