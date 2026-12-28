import { NavLink } from "react-router-dom";

const ICONO_DE_SIEMPRE = { ver: true, trazo: 1.8, tamano: 18 };

/**
 * Un link del navbar. `icono`: la voz de la variante ({ ver, trazo, tamano }, navbar_style.js); sin él, el de siempre.
 * Los enlaces a secciones usan el hash; no se marcan todos activos en Inicio.
 */
export default function NavbarLink({ item, onNavigate, base, active, inactive, icono = ICONO_DE_SIEMPRE }) {
  const Icono = icono.ver === false ? null : item.icon;
  const contenido = <>{Icono && <Icono size={icono.tamano} strokeWidth={icono.trazo} aria-hidden="true" className="shrink-0" />}<span>{item.label}</span></>;
  if (item.to.includes("#")) return <a href={item.to} onClick={onNavigate} className={[base, inactive].join(" ")}>{contenido}</a>;
  return <NavLink to={item.to} end={item.exact} onClick={onNavigate}
    className={({ isActive }) => [base, isActive ? active : inactive].join(" ")}>{contenido}</NavLink>;
}
