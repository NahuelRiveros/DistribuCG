import { useState, useEffect } from "react";
import NavbarLink from "./navbar_link.jsx";
import NavbarDropdown from "./navbar_dropdown.jsx";
import { TONOS_BARRA } from "../navbar_style.js";

/** Los links de escritorio. `tono`: uno de TONOS_BARRA (pastillas, la de siempre; linea; oscura). */
export default function NavbarDesktop({ config, tono = TONOS_BARRA.pastillas }) {
  const [openDropdownId, setOpenDropdownId] = useState(null);

  function toggleDropdown(id) {
    setOpenDropdownId((prev) => (prev === id ? null : id));
  }

  function closeDropdown() {
    setOpenDropdownId(null);
  }

  // El click-afuera ya lo maneja cada NavbarDropdown (conoce su trigger y su
  // panel, aunque el panel esté portado a document.body). Un handler acá
  // duplicaba esa lógica pero sin saber del portal: al clickear un link del
  // panel, mousedown caía "afuera" de navRef y cerraba el dropdown antes de
  // que el click llegara a dispararse, así que el NavLink nunca navegaba.

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") closeDropdown();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={tono.contenedor}>
      {config.links?.map((link) => (
        <NavbarLink key={link.to} item={link} onNavigate={closeDropdown} base={tono.link} active={tono.activo} inactive={tono.inactivo} icono={tono.icono} />
      ))}

      {config.dropdowns?.map((dropdown) => (
        <NavbarDropdown
          key={dropdown.id}
          dropdown={dropdown}
          open={openDropdownId === dropdown.id}
          onToggle={() => toggleDropdown(dropdown.id)}
          onClose={closeDropdown}
          tono={tono}
        />
      ))}
    </div>
  );
}
