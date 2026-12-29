import { Link } from "react-router-dom";
import { ArrowRight, Package, Plus } from "lucide-react";
import StockBadge from "./stock_badge.jsx";

/**
 * Card de catálogo B2B (kiosco/almacén reordenando, no D2C de impulso) —
 * jerarquía pensada para escanear muchos SKU rápido: 1) foto+marca para reconocer el producto de un vistazo
 * (en mayorista se compra por marca tanto como por producto), 2) precio como ancla visual más fuerte de la card
 * (tipografía de marca, no el nombre), 3) stock como semáforo de color, 4) oferta (precio_anterior) si existe.
 * El botón de agregar usa --kt-accent-comercial, el tono que el sistema reserva para "el punto exacto donde se
 * convierte una venta" (ver index.css). Mismo criterio en el detalle de producto (ver producto_detalle_page.jsx).
 *
 * Forma: la de la vitrina (esquinas grandes, borde fino, sombra suave al pasar), igual con cualquier estilo,
 * para que la tarjeta se vea como el inicio. El botón es redondo junto al precio, solo con el ícono,
 * y su nombre ("Agregar", "Agregando…", "Sin stock") va en aria-label.
 */

export default function ProductCard({
  name, brand, image, to, price, pricePrefix, previousPrice, discountPercent,
  presentation, stock, unavailable, onAdd, busy, message, error,
  taxNote = "IVA incluido", emptyPriceLabel = "Consultá disponibilidad", linkLabel = "Ver opciones",
}) {
  const accion = unavailable ? "Sin stock" : busy ? "Agregando…" : "Agregar";
  return (
    <article className="kt-card group flex min-w-0 flex-col rounded-[1.75rem] border border-(--kt-border) bg-white p-1.5 hover:border-transparent hover:shadow-[0_24px_48px_-20px_rgb(14_43_77/.35)]">
      <Link to={to} className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[1.35rem] bg-(--kt-bg-soft)">
        {image
          ? <img src={image} alt={name} loading="lazy" decoding="async" className="h-full w-full object-contain p-4 mix-blend-multiply transition duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none" />
          : <Package size={40} strokeWidth={1.25} aria-hidden="true" className="text-(--kt-ink-mute)" />}
        {!!discountPercent && (
          <span className="kt-display absolute left-2.5 top-2.5 rounded-full bg-(--kt-accent-comercial) px-2.5 py-1 text-xs font-extrabold text-white">-{discountPercent}%</span>
        )}
        {unavailable && (
          <span className="absolute right-2.5 top-2.5 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-rose-700">Sin stock</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-3 sm:px-3">
        {brand && <p className="truncate text-[11px] font-semibold text-(--kt-ink-soft)">{brand}</p>}
        <Link to={to} className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-(--kt-ink) hover:text-(--kt-accent-comercial) sm:text-[15px]">{name}</Link>
        {presentation && <p className="mt-1 truncate text-xs text-(--kt-ink-soft)">{presentation}</p>}
        <StockBadge stock={stock} className="mt-2" />

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          {price ? (
            <div className="min-w-0">
              {previousPrice && <p className="text-xs text-(--kt-ink-mute) line-through">{previousPrice}</p>}
              {pricePrefix && <p className="text-[11px] font-semibold text-(--kt-ink-soft)">{pricePrefix.trim()}</p>}
              <p className={`kt-display truncate text-lg font-extrabold leading-tight tracking-tight sm:text-xl ${previousPrice ? "text-(--kt-accent-comercial)" : "text-(--kt-ink)"}`}>{price}</p>
              {taxNote && <p className="text-[10px] text-(--kt-ink-soft)">{taxNote}</p>}
            </div>
          ) : (
            <p className="text-sm font-semibold text-(--kt-ink-soft)">{emptyPriceLabel}</p>
          )}

          {onAdd ? (
            <button type="button" onClick={onAdd} disabled={busy || unavailable} aria-label={accion} title={accion}
              className={`flex size-11 shrink-0 items-center justify-center rounded-full bg-(--kt-accent-comercial) text-white transition hover:bg-(--kt-accent-comercial-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--kt-accent-comercial) disabled:cursor-not-allowed disabled:opacity-40 ${error ? "kt-shake" : ""}`}>
              <Plus size={20} strokeWidth={2.5} aria-hidden="true" key={message ? "added" : "idle"} className={message ? "kt-pop" : ""} />
            </button>
          ) : (
            <Link to={to} aria-label={linkLabel} title={linkLabel}
              className="flex size-11 shrink-0 items-center justify-center rounded-full border border-(--kt-border) text-(--kt-ink) transition hover:border-(--kt-ink) hover:bg-(--kt-ink) hover:text-white">
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
        </div>
        {(message || error) && <p role={error ? "alert" : "status"} className={`mt-2 text-xs ${error ? "text-rose-700" : "text-emerald-700"}`}>{error || message}</p>}
      </div>
    </article>
  );
}
