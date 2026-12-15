import NavbarDesktop from "../piezas/navbar_desktop.jsx";
import NavbarMarca from "../piezas/navbar_marca.jsx";
import NavbarAcciones from "../piezas/navbar_acciones.jsx";
import { UI_NAVBAR as S } from "../navbar_style.js";

/** Clásica (por defecto): logo, menú y cuenta en una sola fila. */
export default function NavbarClasica({ nav }) {
  return (
    <header className={S.barra_header}>
      <div className={S.barra_linea_acento} aria-hidden="true" />
      <nav aria-label="Navegación principal" className={S.barra_nav_container}>
        <NavbarMarca brand={nav.config.brand} />
        <NavbarDesktop config={nav.config} />
        <NavbarAcciones nav={nav} />
      </nav>
    </header>
  );
}
