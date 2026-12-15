import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ContactosFooter, DerechosFooter, FooterColumn, FooterLink, LinksAyuda, MarcaFooter } from "../piezas/footer_links.jsx";

/**
 * Completo (por defecto). Segunda vuelta de diseño: la primera versión tenía estética "panel técnico"
 * (scan line animada, grillas de puntos, status blink, mono uppercase por todos lados) — más "dashboard de
 * sistema" que footer de una distribuidora de productos. Acá: fondo sólido (--kt-night, sin texturas que le
 * resten contraste al texto), una banda de llamado a la acción real arriba y el nombre del negocio presente.
 */
export default function FooterCompleto({ datos }) {
  const { diferenciales, callout, legal, contactos, comercioActivo, tienda, llamado, marca } = datos;
  return (
    <footer className="kt-body relative overflow-hidden bg-(--kt-night) text-white">
      {/* Marca de agua sutil del isotipo: da profundidad sin competir con el texto. */}
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-[0.07] blur-3xl"
        style={{ background: "radial-gradient(circle, var(--kt-turquoise) 0%, transparent 70%)" }}
      />

      {/* Línea superior: acento de marca, estática. */}
      <div className="h-0.75 bg-linear-to-r from-(--kt-petrol) via-(--kt-turquoise) to-(--kt-petrol)" />

      {/* Banda de llamado a la acción — un footer de tienda tiene que seguir vendiendo, no solo despedir la página. */}
      {comercioActivo && (
        <div className="relative border-b border-white/10 bg-black/15">
          <div className="mx-auto flex max-w-7xl flex-col items-start gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="kt-display text-xl font-bold text-white sm:text-2xl">{llamado.titulo}</h3>
              {llamado.texto && <p className="mt-1 text-sm text-slate-300">{llamado.texto}</p>}
            </div>
            <Link
              to={tienda.catalogo}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-(--kt-accent-comercial) px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-(--kt-accent-comercial-hover)"
            >
              Ver catálogo <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      )}

      <div className="relative mx-auto w-full max-w-7xl px-6">
        <div className="grid grid-cols-1 gap-x-10 gap-y-12 py-14 md:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr_1fr]">

          <div className="space-y-4">
            <MarcaFooter marca={marca} />
            <p className="max-w-70 text-sm leading-6 text-slate-300">{marca.tagline}</p>
          </div>

          {comercioActivo && (
            <FooterColumn label="Comprar">
              {tienda.linksFooter.map((link) => <FooterLink key={link.to} to={link.to} icon={link.icon}>{link.label}</FooterLink>)}
            </FooterColumn>
          )}

          {/* id="contacto": a donde llevan "Contacto" y el botón de arrepentimiento. */}
          <div id="contacto" className="scroll-mt-24">
            <FooterColumn label="Ayuda">
              <LinksAyuda comercioActivo={comercioActivo} />
            </FooterColumn>
            {comercioActivo && <p className="mt-4 text-xs leading-5 text-slate-400">{tienda.aviso}</p>}
            <ContactosFooter contactos={contactos} className="mt-5 border-t border-white/10 pt-5" />
          </div>

          {diferenciales.length > 0 && (
            <div>
              <FooterColumn label="¿Por qué elegirnos?">
                {diferenciales.map((item, i) => (
                  <li key={`${item.titulo}-${i}`} className="flex items-start gap-2.5">
                    <item.icon size={15} className="mt-0.5 shrink-0 text-(--kt-accent-on-dark)" />
                    <div>
                      <div className="text-sm font-semibold text-white">{item.titulo}</div>
                      <div className="text-xs leading-5 text-slate-400">{item.texto}</div>
                    </div>
                  </li>
                ))}
              </FooterColumn>

              {callout && (
                <div className="mt-5 rounded-2xl border border-(--kt-turquoise)/20 bg-(--kt-turquoise)/10 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-(--kt-accent-on-dark)">{callout.titulo}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-200">{callout.texto}</p>
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      <DerechosFooter legal={legal} />
    </footer>
  );
}
