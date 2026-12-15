import { ArrowUpRight, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { authLink } from "../../../controls/acceso/return_to.js";
import { nombreCompleto } from "../../../auth/datos_usuario.js";
import NavbarUserBox, { InicialesUsuario } from "./navbar_userbox.jsx";
import { UI_NAVBAR as S } from "../navbar_style.js";

// Sobre fondo oscuro, los extras de los rubros (carrito) usan las mismas variables: se les cambian solo acá.
const EXTRAS_SOBRE_OSCURO = "flex items-center gap-2 [--kt-ink:#ffffff] [--kt-turquoise-soft:rgb(255_255_255/0.12)]";

/**
 * Lo de la derecha del navbar: extras del proyecto, la cuenta o "Ingresar", y el botón del menú en el celular.
 * `oscura`: la barra tiene fondo oscuro, así que los botones y textos van en claro.
 */
export default function NavbarAcciones({ nav, oscura = false }) {
  const { config, usuario, cargando, returnTo, menuAbierto, abrirMenu } = nav;
  return (
    <div className="flex shrink-0 items-center gap-2">
      <div className={oscura ? EXTRAS_SOBRE_OSCURO : "contents"}>{config.extras?.map((Extra, i) => <Extra key={i} />)}</div>
      <div className="hidden lg:block">
        {cargando ? <span className={`text-sm ${oscura ? "text-white/80" : "text-slate-500"}`}>Ingresando…</span> : usuario
          ? <div className={oscura ? "rounded-2xl bg-white text-(--kt-ink)" : undefined}><NavbarUserBox links={config.accountLinks} /></div>
          : <Link to={authLink("/login", returnTo)} className={oscura ? `${S.btn_login_desktop} !bg-white !text-(--kt-night) hover:!bg-white/90` : S.btn_login_desktop}>Ingresar <ArrowUpRight size={17} aria-hidden="true" /></Link>}
      </div>
      {!cargando && !usuario && <Link to={authLink("/login", returnTo)} className={`hidden min-h-11 items-center px-2 text-xs font-bold min-[380px]:inline-flex lg:hidden ${oscura ? "text-white" : "text-(--kt-night)"}`}>Ingresar</Link>}
      {/* En celular, solo las iniciales: abren el menú, donde está la cuenta. */}
      {!cargando && usuario && <button type="button" onClick={abrirMenu} aria-label={`Mi cuenta: ${nombreCompleto(usuario)}`}
        className="flex h-11 w-11 items-center justify-center rounded-full lg:hidden"><InicialesUsuario usuario={usuario} className="h-9 w-9" /></button>}
      <button type="button" onClick={abrirMenu} aria-label="Abrir menú" aria-expanded={menuAbierto}
        className={S.btn_hamburguesa + " lg:hidden"}><Menu size={21} aria-hidden="true" /><span className="hidden sm:inline">Menú</span></button>
    </div>
  );
}
