import { Link } from "react-router-dom";
import LogoMoovs from "../../../controls/brand/logo_moovs.jsx";
import { UI_NAVBAR as S } from "../navbar_style.js";

/** El logo del navbar, con link al inicio. `clara`: sobre un fondo oscuro. */
export default function NavbarMarca({ brand, clara = false }) {
  return (
    <Link to={brand.linkTo} className={S.brand_link} aria-label={brand.titulo}>
      {brand.logoUrl ? <img src={brand.logoUrl} alt={brand.titulo} className="h-10 max-w-36 object-contain" /> : <LogoMoovs size="sm" variant={clara ? "light" : "dark"} />}
    </Link>
  );
}
