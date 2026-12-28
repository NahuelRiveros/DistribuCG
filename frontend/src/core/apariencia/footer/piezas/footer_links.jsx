import { createContext, useContext } from "react";
import { Link } from "react-router-dom";
import { Phone, Undo2, Scale } from "lucide-react";
import { iconoHome } from "../../../controls/config/home_iconos.js";
import LogoMoovs from "../../../controls/brand/logo_moovs.jsx";
import { VOCES_FOOTER } from "../footer_voces.js";

// Lo que comparten las variantes del footer. Cada variante elige el tono con <TonoFooter value="claro">; sin eso,
// oscuro (el de siempre).

const TONOS = {
  oscuro: {
    titulo: "text-white", link: "text-slate-300 hover:text-white", icono: "text-(--kt-accent-on-dark)",
    fuerte: "text-white", texto: "text-slate-300", suave: "text-slate-400", borde: "border-white/10", logo: "light",
  },
  claro: {
    titulo: "text-(--kt-ink)", link: "text-(--kt-ink-soft) hover:text-(--kt-ink)", icono: "text-(--kt-teal-700)",
    fuerte: "text-(--kt-ink)", texto: "text-(--kt-ink-soft)", suave: "text-(--kt-ink-soft)", borde: "border-(--kt-border)", logo: "dark",
  },
};
const ContextoTono = createContext("oscuro");
export const TonoFooter = ContextoTono.Provider;
const useTono = () => TONOS[useContext(ContextoTono)] ?? TONOS.oscuro;

// La voz de cada variante (EST-26), en footer_voces.js. Cada variante elige la suya con <VozFooter value="simple">;
// sin eso, la del completo (la de siempre).
const ContextoVoz = createContext("completo");
export const VozFooter = ContextoVoz.Provider;
const useVoz = () => VOCES_FOOTER[useContext(ContextoVoz)] ?? VOCES_FOOTER.completo;

export function FooterColumn({ label, children }) {
  const t = useTono();
  const v = useVoz();
  return (
    <div>
      <h4 className={`mb-4 ${v.titulo} ${t.titulo}`}>{label}</h4>
      <ul className="space-y-3">{children}</ul>
    </div>
  );
}

const FOOTER_LINK_CLASS = "flex items-center gap-2.5 transition-colors";

/** El ícono de un link, según la voz de la variante (o nada, si la voz no muestra íconos). */
function IconoLink({ icon: Icon, voz, t }) {
  return voz.icono.ver ? <Icon size={voz.icono.tamano} strokeWidth={voz.icono.trazo} aria-hidden="true" className={`shrink-0 ${t.icono}`} /> : null;
}

export function FooterLink({ to, icon, children }) {
  const t = useTono();
  const v = useVoz();
  return (
    <li>
      <Link to={to} className={`${FOOTER_LINK_CLASS} ${v.link} ${t.link}`}>
        <IconoLink icon={icon} voz={v} t={t} />
        {children}
      </Link>
    </li>
  );
}

// Para links a sitios externos (ej. argentina.gob.ar) — <Link> de react-router
// es solo para rutas internas de la SPA, un href absoluto ahí navega mal.
export function ExternalFooterLink({ href, icon, children }) {
  const t = useTono();
  const v = useVoz();
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${FOOTER_LINK_CLASS} ${v.link} ${t.link}`}>
        <IconoLink icon={icon} voz={v} t={t} />
        {children}
      </a>
    </li>
  );
}

/** Contacto y, con tienda, los links que pide la ley. Van en toda variante. */
export function LinksAyuda({ comercioActivo }) {
  return (
    <>
      <FooterLink to="/#contacto" icon={Phone}>Contacto</FooterLink>
      {comercioActivo && (
        <>
          {/* Resolución 424/2020 (Secretaría de Comercio Interior): exige un
              link accesible desde la home, no un logo/gráfico específico —
              no hay un asset oficial que descargar para esto. */}
          <FooterLink to="/#contacto" icon={Undo2}>Botón de arrepentimiento</FooterLink>
          <ExternalFooterLink href="https://www.argentina.gob.ar/economia/industria-y-comercio/defensadelconsumidor" icon={Scale}>
            Defensa del Consumidor
          </ExternalFooterLink>
        </>
      )}
    </>
  );
}

/** Los contactos reales del proyecto (home_config.js), nunca inventados. */
export function ContactosFooter({ contactos, className = "" }) {
  const t = useTono();
  const v = useVoz();
  if (!contactos.length) return null;
  return (
    <ul className={`space-y-2.5 ${className}`}>
      {contactos.map(({ id, icono, valor, href }) => {
        const Icon = iconoHome(icono);
        const contenido = (
          <>
            <Icon size={14} strokeWidth={v.icono.trazo} aria-hidden="true" className={`shrink-0 ${t.icono}`} />
            <span className={`text-xs leading-5 ${t.texto}`}>{valor}</span>
          </>
        );
        return (
          <li key={id} className="flex items-center gap-2">
            {href && href !== "#" ? (
              <a href={href} className="flex items-center gap-2 hover:text-white">{contenido}</a>
            ) : contenido}
          </li>
        );
      })}
    </ul>
  );
}

/** Logo con el nombre y el rubro del negocio. */
export function MarcaFooter({ marca }) {
  const t = useTono();
  return (
    <div className="flex items-center gap-3">
      {marca.logoMuestraNombre ? (
        <div>
          <LogoMoovs size="sm" variant={t.logo} slot="footer" />
          <p className={`mt-1 text-xs ${t.suave}`}>{marca.rubro}</p>
        </div>
      ) : (
        <>
          <LogoMoovs size="md" variant={t.logo} slot="footer" />
          <div>
            <p className={`kt-display text-lg font-bold leading-tight ${t.fuerte}`}>{marca.nombre}</p>
            <p className={`text-xs ${t.suave}`}>{marca.rubro}</p>
          </div>
        </>
      )}
    </div>
  );
}

/** Derechos y, si el proyecto lo pide, quién hizo el sistema. */
export function DerechosFooter({ legal }) {
  const t = useTono();
  return (
    <div className={`relative border-t ${t.borde}`}>
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 px-6 py-5 sm:flex-row sm:justify-between">
        <p className={`text-xs tracking-wide ${t.texto}`}>
          © {new Date().getFullYear()} · <span className={`font-semibold ${t.fuerte}`}>{legal.nombreDerechos}</span> · Todos los derechos reservados.
        </p>
        {legal.mostrarDesarrolladoPor && (
          <p className={`text-[11px] tracking-wide ${t.suave}`}>
            Sistema de gestión · {legal.desarrolladoPor}
          </p>
        )}
      </div>
    </div>
  );
}
