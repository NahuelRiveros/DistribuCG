import { Link } from "react-router-dom";
import LogoMoovs from "../../../controls/brand/logo_moovs.jsx";

/**
 * Partido: la marca de un lado (color de marca con textura de grano, logo, un titular grande y, en escritorio, los
 * diferenciales del negocio con sus íconos; foto opcional en brandConfig.imagenAcceso) y el formulario del otro, que entra con una animación corta. En el celular la marca queda
 * como una franja arriba, así el formulario se ve sin bajar. La foto lleva un velo oscuro encima para que el texto
 * blanco se lea sobre cualquier imagen.
 */
export default function AccesoPartido({ title, subtitle, children, marca, Titulo = "h1" }) {
  const fondo = marca.imagen
    ? { backgroundImage: `linear-gradient(rgb(0 0 0 / 0.55), rgb(0 0 0 / 0.55)), url(${JSON.stringify(marca.imagen)})`, backgroundSize: "cover", backgroundPosition: "center" }
    : undefined;
  return (
    <div className="grid bg-(--kt-bg) lg:min-h-[calc(100dvh-88px)] lg:grid-cols-[1.05fr_1fr]">
      <aside className="kt-grano relative isolate overflow-hidden bg-(--kt-night) px-6 py-8 text-white sm:px-10 lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-14" style={fondo}>
        {!marca.imagen && <>
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-40 -z-10 h-[28rem] w-[28rem] rounded-full opacity-30 blur-3xl"
            style={{ background: "radial-gradient(circle, var(--kt-turquoise) 0%, transparent 70%)" }} />
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full opacity-20 blur-3xl"
            style={{ background: "radial-gradient(circle, var(--kt-teal-500) 0%, transparent 70%)" }} />
        </>}
        <Link to="/" className="relative inline-flex" aria-label="Volver al inicio"><LogoMoovs size="sm" variant="light" slot="footer" /></Link>
        <div className="relative mt-4 lg:mt-0">
          <p className="kt-display text-xl font-bold leading-[1.05] sm:text-2xl lg:text-5xl">{marca.nombre}</p>
          {marca.tagline && <p className="mt-3 max-w-md text-sm leading-6 text-white/80 lg:mt-5 lg:text-lg lg:leading-7">{marca.tagline}</p>}
          {/* Lo que promete el negocio, con sus íconos en un aro fino. En el celular no va: el formulario primero. */}
          {marca.diferenciales?.length > 0 && (
            <ul className="mt-10 hidden max-w-md space-y-5 lg:block">
              {marca.diferenciales.map(({ icon: Icono, titulo, texto }, i) => (
                <li key={i} className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 text-(--kt-accent-on-dark)">
                    {Icono && <Icono size={18} strokeWidth={1.6} aria-hidden="true" />}
                  </span>
                  <span>
                    <span className="kt-display block text-sm font-semibold">{titulo}</span>
                    {texto && <span className="mt-0.5 block text-sm leading-6 text-white/70">{texto}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="relative hidden h-1 w-16 bg-(--kt-accent-on-dark) lg:block" aria-hidden="true" />
      </aside>
      <section className="flex items-start justify-center px-4 py-10 sm:px-8 lg:items-center lg:py-14">
        <div className="kt-a1 w-full max-w-md">
          <Titulo className="kt-display text-2xl font-bold tracking-tight sm:text-4xl">{title}</Titulo>
          <p className="mt-2 text-sm text-(--kt-ink-soft)">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  );
}
