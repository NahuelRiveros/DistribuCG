import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../auth/auth_context.jsx";
import { filtrarNavbarPorRol } from "./navbar_permissions.js";
import { navbar_config } from "../../config/navbar_config/main.js";

/**
 * Lo que comparten todas las variantes del navbar (EST-09): el menú ya filtrado por rol, la sesión, a dónde volver
 * después de ingresar y el menú del celular, que se cierra solo al pasar a escritorio. Las variantes solo dibujan.
 */
export function useNavbar() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  const returnTo = location.pathname + location.search + location.hash;
  const config = filtrarNavbarPorRol(navbar_config, usuario);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const cerrar = () => { if (media.matches) setMenuAbierto(false); };
    media.addEventListener("change", cerrar);
    return () => media.removeEventListener("change", cerrar);
  }, []);
  return { config, usuario, cargando, returnTo, menuAbierto, abrirMenu: () => setMenuAbierto(true), cerrarMenu: () => setMenuAbierto(false) };
}
