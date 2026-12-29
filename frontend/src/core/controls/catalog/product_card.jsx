import { Link } from "react-router-dom";
import { ArrowRight, Package, ShoppingBag } from "lucide-react";
import ActionButton from "../ui/botones/action_button.jsx";
import { TARJETA_FORMA } from "../ui/estilos.js";
import StockBadge from "./stock_badge.jsx";

/**
 * Card de catálogo B2B (kiosco/almacén reordenando, no D2C de impulso) —
 * jerarquía pensada para escanear muchos SKU rápido, no para "enamorar" con
 * storytelling: 1) foto+marca para reconocer el producto de un vistazo
 * (en mayorista se compra por marca tanto como por producto), 2) precio como
 * ancla visual más fuerte de la card (tipografía de marca, no el nombre),
 * 3) stock como semáforo de color, no un texto más a leer, 4) oferta
 * (precio_anterior) si existe. El CTA usa --kt-accent-comercial, el tono que el
 * sistema de diseño reserva para "el punto exacto donde se convierte una venta"
 * (ver index.css). Mismo criterio en el detalle de producto (ver producto_detalle_page.jsx).
 *
 * Forma: la foto va en un marco interno con la presentación y la oferta encima, como etiquetas de góndola;
 * esquinas, borde y sombra salen del modelo del estilo (TARJETA_FORMA), así cada estilo la dibuja a su manera.
 */

export default function ProductCard({
  name, brand, image, to, price, pricePrefix, previousPrice, discountPercent,
  presentation, stock, unavailable, onAdd, busy, message, error,
  taxNote = "IVA incluido", emptyPriceLabel = "Consultá disponibilidad", linkLabel = "Ver opciones",
}) {
  return (
    <article className={`kt-card group flex min-w-0 flex-col ${TARJETA_FORMA} border-(--kt-tarjeta-borde-color) bg-white p-2`}>
      <Link to={to} className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[calc(var(--kt-tarjeta-radio)*.75)] bg-(--kt-bg-soft)">
        {image
          ? <img src={image} alt={name} loading="lazy" decoding="async" className="h-full w-full object-contain p-4 transition duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none" />
          : <Package size={40} strokeWidth={1.25} aria-hidden="true" className="text-(--kt-ink-mute)" />}
        {!!discountPercent && (
          <span className="kt-display absolute left-2.5 top-2.5 -rotate-6 rounded-full bg-(--kt-accent-comercial) px-2.5 py-1 text-sm font-extrabold text-white shadow-md">
            -{discountPercent}%
          </span>
        )}
        {unavailable && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-rose-700 shadow-sm">Sin stock</span>
        )}
        {presentation && (
          <span className="absolute bottom-2.5 left-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-(--kt-ink) shadow-sm">{presentation}</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1 px-1.5 pb-1.5 pt-3 sm:px-2">
        {brand && <p className="truncate text-[10px] font-extrabold tracking-[.16em] text-(--kt-accent-comercial) uppercase">{brand}</p>}
        <Link to={to} className="line-clamp-2 text-sm font-bold leading-snug text-(--kt-ink) hover:underline sm:text-[15px]">{name}</Link>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1.5 pt-3">
          {price ? (
            <div className="min-w-0">
              {previousPrice && <p className="text-xs text-(--kt-ink-mute) line-through">{previousPrice}</p>}
              <p className="kt-display text-xl font-extrabold leading-none tracking-tight text-(--kt-ink) sm:text-2xl">
                {pricePrefix && <span className="text-sm font-bold text-(--kt-ink-soft)">{pricePrefix}</span>}{price}
              </p>
              {taxNote && <p className="mt-1 text-[11px] text-(--kt-ink-soft)">{taxNote}</p>}
            </div>
          ) : (
            <p className="text-sm font-semibold text-(--kt-ink-soft)">{emptyPriceLabel}</p>
          )}
          <StockBadge stock={stock} />
        </div>

        <div className="pt-3">
          {onAdd ? (
            <ActionButton variante="compra" onClick={onAdd} disabled={busy || unavailable} className={`w-full px-2! ${error ? "kt-shake" : ""}`}>
              <ShoppingBag size={16} aria-hidden="true" key={message ? "added" : "idle"} className={message ? "kt-pop" : ""} />
              {unavailable ? "Sin stock" : busy ? "Agregando…" : "Agregar"}
            </ActionButton>
          ) : (
            <Link to={to} className="group/ver flex min-h-11 items-center justify-center gap-2 rounded-(--kt-boton-radio) border border-(--kt-border) px-2 text-sm font-bold text-(--kt-ink) transition hover:border-(--kt-ink)">
              {linkLabel}<ArrowRight size={15} aria-hidden="true" className="transition group-hover/ver:translate-x-0.5" />
            </Link>
          )}
        </div>
        {(message || error) && <p role={error ? "alert" : "status"} className={`text-xs ${error ? "text-rose-700" : "text-emerald-700"}`}>{error || message}</p>}
      </div>
    </article>
  );
}
