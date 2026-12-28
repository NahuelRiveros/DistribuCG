import { ContactosFooter, DerechosFooter, FooterColumn, FooterLink, LinksAyuda, MarcaFooter, VozFooter } from "../piezas/footer_links.jsx";

/**
 * Simple: una franja con la marca, los links para comprar, la ayuda (con los links que pide la ley) y los contactos.
 * Sin llamado a comprar ni "por qué elegirnos": para tiendas que prefieren un pie liviano. Su voz es solo texto: títulos con
 * la letra de títulos y links sin íconos (los contactos sí, porque el ícono dice qué es cada dato).
 */
export default function FooterSimple({ datos }) {
  const { legal, contactos, comercioActivo, tienda, marca } = datos;
  return (
    <VozFooter value="simple">
    <footer className="kt-body relative bg-(--kt-night) text-white">
      <div className="h-0.75 bg-(--kt-turquoise)" />
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-10 md:grid-cols-[1.2fr_1fr_1fr]">
        <div className="space-y-3">
          <MarcaFooter marca={marca} />
          {marca.tagline && <p className="max-w-80 text-sm leading-6 text-slate-300">{marca.tagline}</p>}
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
  );
}
