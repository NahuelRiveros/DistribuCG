import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ContactosFooter, DerechosFooter, FooterColumn, FooterLink, LinksAyuda, MarcaFooter, TonoFooter, VozFooter } from "../piezas/footer_links.jsx";

/**
 * Claro (editorial): fondo claro y texto oscuro. Arriba, el llamado a comprar como un titular grande con un link
 * subrayado al catálogo; debajo, marca, comprar, ayuda y contactos separados por líneas finas. Su voz: títulos de
 * columna grandes con la letra de títulos e íconos finos.
 */
export default function FooterClaro({ datos }) {
  const { legal, contactos, comercioActivo, tienda, llamado, marca } = datos;
  return (
    <TonoFooter value="claro">
      <VozFooter value="claro">
      <footer className="kt-body relative border-t border-(--kt-border) bg-(--kt-bg-soft) text-(--kt-ink)">
        {comercioActivo && (
          <div className="mx-auto flex max-w-7xl flex-col gap-6 border-b border-(--kt-border) px-6 pb-10 pt-14 md:flex-row md:items-end md:justify-between">
            <p className="kt-display max-w-2xl text-3xl font-semibold leading-[1.05] sm:text-4xl lg:text-5xl">{llamado.titulo}</p>
            <Link to={tienda.catalogo}
              className="group inline-flex shrink-0 items-center gap-2 border-b border-current pb-1 text-sm font-semibold text-(--kt-ink) transition-colors hover:text-(--kt-teal-700)">
              Ver catálogo <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
            </Link>
          </div>
        )}
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-[1.2fr_1fr_1fr]">
          <div className="space-y-3">
            <MarcaFooter marca={marca} />
            {marca.tagline && <p className="max-w-80 text-sm leading-6 text-(--kt-ink-soft)">{marca.tagline}</p>}
          </div>

          {comercioActivo ? (
            <FooterColumn label="Comprar">
              {tienda.linksFooter.map((link) => <FooterLink key={link.to} to={link.to} icon={link.icon}>{link.label}</FooterLink>)}
            </FooterColumn>
          ) : <div className="hidden md:block" />}

          {/* id="contacto": a donde llevan "Contacto" y el botón de arrepentimiento. */}
          <div id="contacto" className="scroll-mt-24">
            <FooterColumn label="Ayuda">
              <LinksAyuda comercioActivo={comercioActivo} />
            </FooterColumn>
            <ContactosFooter contactos={contactos} className="mt-5" />
          </div>
        </div>
        <DerechosFooter legal={legal} />
      </footer>
      </VozFooter>
    </TonoFooter>
  );
}
