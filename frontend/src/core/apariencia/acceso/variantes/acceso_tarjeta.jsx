import { Link } from "react-router-dom";
import LogoMoovs from "../../../controls/brand/logo_moovs.jsx";
/**
 * Tarjeta (por defecto): el formulario en una tarjeta centrada. Toma la forma de tarjeta del modelo (EST-15); sin
 * modelo, 1rem × 1,5 da las esquinas y el borde de siempre.
 */
export default function AccesoTarjeta({ title, subtitle, children, Titulo = "h1" }) {
  return <div className="bg-(--kt-bg-soft) px-4 py-10 sm:py-16"><section className="mx-auto w-full max-w-md rounded-[calc(var(--kt-tarjeta-radio)*1.5)] border-solid [border-width:var(--kt-tarjeta-borde)] border-(--kt-tarjeta-borde-color) bg-(--kt-bg) p-6 shadow-sm sm:p-8">
    <Link to="/" className="mb-6 inline-flex" aria-label="Volver al inicio"><LogoMoovs size="sm" /></Link>
    <Titulo className="kt-display text-2xl font-bold">{title}</Titulo>
    <p className="mt-2 text-sm text-(--kt-ink-soft)">{subtitle}</p><div className="mt-6">{children}</div>
  </section></div>;
}
