import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MessageCircle, Package, Search } from "lucide-react";
import { useAuth } from "../../../core/auth/auth_context.jsx";
import { useFooter } from "../../../core/apariencia/footer/use_footer.js";
import { brandConfig } from "../../../proyecto/config/brand_config.js";
import { HOME_TIENDA, HOME_VALOR } from "../../../proyecto/config/home_config.js";
import { storefrontConfig as config } from "../storefront_config.js";
import { getProductos, getOfertas, VISTA_TIENDA } from "../api/producto_distribuidora_api.js";
import { getCategorias } from "../api/categoria_distribuidora_api.js";
import OfertasDestacadas from "./ofertas_destacadas.jsx";
import FilasPorFamilia from "./filas_por_familia.jsx";
import { elegirFamiliasDestacadas } from "../utils/categoria_jerarquia.js";
import "./home.css";

// Tarjetas de la góndola: el fondo va rotando; la última siempre lleva a todo el catálogo.
const TONOS_FAMILIA = [
  { tarjeta: "bg-(--kt-petrol) text-white", numero: "text-blue-200" },
  { tarjeta: "border border-(--kt-border) bg-white text-(--kt-ink)", numero: "text-(--kt-ink-soft)" },
  { tarjeta: "bg-(--kt-accent-comercial) text-white hover:bg-(--kt-accent-comercial-hover)", numero: "text-white/80" },
  { tarjeta: "bg-blue-100 text-(--kt-ink)", numero: "text-(--kt-ink-soft)" },
];
const TONOS_PALABRA = [
  "border-2 border-(--kt-ink)",
  "bg-(--kt-petrol) text-white",
  "border-2 border-(--kt-ink)",
  "bg-(--kt-accent-comercial) text-white",
  "border-2 border-(--kt-ink)",
  "bg-blue-100",
];
const FAMILIAS_VISIBLES = 8;
const titulo = "kt-display font-extrabold tracking-[-.035em]";
const tarjetaFamilia = "flex h-48 w-60 snap-start flex-col justify-between rounded-[1.75rem] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-(--kt-petrol)/10 sm:h-56 sm:w-72 sm:p-7";
// En escritorio la góndola arranca alineada con el resto del contenido (max-w-7xl) y corre hasta el borde.
const margenGondola = "px-4 sm:px-6 xl:px-[calc((100vw_-_80rem)/2_+_1.5rem)]";
const topeGondola = "scroll-px-4 sm:scroll-px-6 xl:scroll-px-[calc((100vw_-_80rem)/2_+_1.5rem)]";

function FotoProducto({ producto }) {
  const [fallo, setFallo] = useState(false);
  return producto.imagen_url && !fallo
    ? <img src={producto.imagen_url} alt="" onError={() => setFallo(true)} className="h-full w-full object-contain p-2" loading="lazy" decoding="async" />
    : <Package size={28} strokeWidth={1.5} aria-hidden="true" className="text-(--kt-petrol)" />;
}

export default function HomeTienda({ textos = HOME_TIENDA }) {
  const navigate = useNavigate();
  const { isAuth, usuario } = useAuth();
  const { contactos } = useFooter();
  const puedeVer = config.enabled && (config.publicCatalog || isAuth);
  const visitante = usuario?.usuario_id ?? "visitante";
  const productos = useQuery({
    queryKey: ["home", "productos", visitante],
    // CAT-61: el recuadro de promociones muestra 3 con foto; el catálogo sigue por orden alfabético.
    queryFn: ({ signal }) => getProductos({ pagina: 1, por_pagina: 3, orden: "con_foto", ...VISTA_TIENDA }, { signal, publicAccess: config.publicCatalog && !isAuth }),
    enabled: puedeVer, staleTime: 60_000,
  });
  const categorias = useQuery({
    queryKey: ["home", "categorias", visitante], queryFn: () => getCategorias(VISTA_TIENDA),
    enabled: puedeVer, staleTime: 5 * 60_000,
  });
  const ofertas = useQuery({
    queryKey: ["storefront", "ofertas", visitante],
    queryFn: ({ signal }) => getOfertas({ limite: 12 }, { signal, publicAccess: config.publicCatalog && !isAuth }),
    enabled: puedeVer, staleTime: 60_000,
  });
  const lista = Array.isArray(productos.data?.data) ? productos.data.data.filter((p) => p.activo !== false && p.variedades?.some((v) => v.precio != null)) : [];
  const promociones = !ofertas.isError && Array.isArray(ofertas.data?.data) ? ofertas.data.data : [];
  const hayOfertas = puedeVer && promociones.length > 0;
  const familias = (Array.isArray(categorias.data) ? categorias.data : []).filter((c) => c.padre_id == null);
  const destacadas = elegirFamiliasDestacadas(Array.isArray(categorias.data) ? categorias.data : [], textos.familiasDestacadas, textos.cantidadFamilias);
  const destacados = hayOfertas ? promociones : lista;
  const fotos = [...destacados.filter((p) => p.imagen_url), ...destacados.filter((p) => !p.imagen_url)].slice(0, 3);
  const destino = hayOfertas ? config.catalogPath + "?oferta=1" : config.catalogPath;
  // Solo un WhatsApp ya cargado en home_config.js: useFooter descarta los "[Tu número acá]".
  const whatsapp = contactos.find((c) => c.id === "whatsapp");
  const palabras = textos.palabras ?? [];
  const buscar = (event) => {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    navigate(config.catalogPath + (q ? "?" + new URLSearchParams({ q }) : ""));
  };

  return <div className="dc-home bg-(--kt-bg-soft) text-(--kt-ink)">
    {/* Portada en mosaico: los recuadros entran uno detrás de otro al abrir. */}
    <section aria-labelledby="home-titulo" className="px-4 pb-4 pt-5 sm:px-6 sm:pt-8">
      <div className="mx-auto grid max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="dc-entra dc-hero-tile flex min-w-0 flex-col justify-between gap-10 rounded-[2rem] bg-(--kt-petrol) p-7 text-white sm:col-span-2 sm:p-10 lg:col-span-4 lg:row-span-2 lg:min-h-[35rem] lg:p-14">
          <p className="dc-section-kicker text-blue-200!">{brandConfig.nombre} — {brandConfig.rubro}</p>
          <div>
            <h1 id="home-titulo" className={`${titulo} text-[clamp(2.75rem,6.4vw,6rem)] leading-[.92]`}>
              {textos.heroTitulo}{textos.heroTituloResaltado && <span className="text-(--kt-accent-on-dark)"> {textos.heroTituloResaltado}</span>}
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-blue-100 sm:text-lg">{textos.heroSubtitulo}</p>
          </div>
          {config.enabled && <div>
            <form role="search" aria-label="Buscar en el catálogo" onSubmit={buscar} className="flex min-w-0 max-w-xl items-center gap-2 rounded-[1.25rem] bg-white p-2 text-(--kt-ink) focus-within:ring-2 focus-within:ring-(--kt-accent-on-dark)">
              <Search size={19} aria-hidden="true" className="ml-3 hidden shrink-0 text-(--kt-ink-soft) sm:block" />
              <label htmlFor="home-busqueda" className="sr-only">{config.labels.search}</label>
              <input id="home-busqueda" name="q" type="search" maxLength={160} placeholder={textos.buscarPlaceholder} className="min-h-12 min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-(--kt-ink-mute)" />
              <button type="submit" className="flex min-h-12 shrink-0 items-center justify-center rounded-[.9rem] bg-(--kt-accent-comercial) px-6 text-sm font-bold text-white transition hover:bg-(--kt-accent-comercial-hover)">Buscar</button>
            </form>
            <Link to={config.catalogPath} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white">{textos.heroCta}<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>}
        </div>

        {config.enabled && <aside aria-label={hayOfertas ? "Promociones destacadas" : "Explorá el catálogo"} style={{ animationDelay: ".1s" }} className="dc-entra flex min-h-[17rem] min-w-0 flex-col justify-between gap-6 rounded-[2rem] bg-(--kt-accent-comercial) p-7 text-white sm:p-8 lg:col-span-2">
          <p className="text-[10px] font-extrabold tracking-[.2em] uppercase">{hayOfertas ? textos.promoEtiqueta : textos.productosEtiqueta}</p>
          <h2 className={`${titulo} text-[2rem] leading-[.95] sm:text-[2.4rem]`}>{hayOfertas ? textos.promoTitulo : textos.productosTitulo}</h2>
          <div className="flex flex-wrap items-center justify-between gap-4">
            {fotos.length > 0 && <div className="flex -space-x-3">{fotos.map((p) => <Link key={p.id} to={config.catalogPath + "/" + p.id} aria-label={`Ver ${p.nombre}`} className="flex size-14 items-center justify-center overflow-hidden rounded-full bg-white ring-4 ring-(--kt-accent-comercial) transition hover:-translate-y-1 sm:size-16"><FotoProducto producto={p} /></Link>)}</div>}
            <Link to={destino} className="inline-flex min-h-11 items-center gap-2 font-bold transition hover:gap-3">{hayOfertas ? textos.promoCta : textos.catalogoCta}<ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
        </aside>}

        <div style={{ animationDelay: ".2s" }} className="dc-entra flex min-h-[17rem] min-w-0 flex-col justify-between gap-6 overflow-hidden rounded-[2rem] border border-(--kt-border) bg-white p-7 sm:p-8 lg:col-span-2">
          <p className="dc-section-kicker text-(--kt-ink-soft)!">{textos.caminoEtiqueta}</p>
          <Reparto />
          <p className={`${titulo} text-[1.9rem] leading-none`}>{textos.caminoTitulo}</p>
        </div>

        {HOME_VALOR.length > 0 && <ul aria-label={textos.valorEtiqueta} className="grid gap-4 sm:col-span-2 sm:grid-cols-2 lg:col-span-6 lg:grid-cols-4">
          {HOME_VALOR.map(({ icon: Icono, label, texto }, i) => {
            const ultimo = i === HOME_VALOR.length - 1;
            return <li key={label} style={{ animationDelay: `${.3 + i * .08}s` }} className="dc-entra flex min-w-0 items-start gap-4 rounded-[1.75rem] border border-(--kt-border) bg-white p-6">
              {Icono && <span aria-hidden="true" className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${ultimo ? "bg-(--kt-accent-comercial-soft) text-(--kt-accent-comercial)" : "bg-blue-100 text-(--kt-petrol)"}`}><Icono size={22} strokeWidth={1.8} /></span>}
              <div className="min-w-0">
                <p className="kt-display text-xl font-bold leading-tight">{label}</p>
                {texto && <p className="mt-1 text-sm leading-6 text-(--kt-ink-soft)">{texto}</p>}
              </div>
            </li>;
          })}
        </ul>}
      </div>
    </section>

    {/* Góndola: las familias entran desde la derecha y las palabras corren al revés, las dos con el scroll. */}
    {puedeVer && <section aria-label={textos.familiasTitulo} className="dc-gondola py-20 sm:py-28">
      <div className="mx-auto mb-8 flex max-w-7xl flex-wrap items-end justify-between gap-5 px-4 sm:mb-10 sm:px-6">
        <div>
          <p className="dc-aparece dc-section-kicker">{textos.familiasTitulo}</p>
          <h2 className={`dc-aparece ${titulo} mt-3 text-[clamp(2.5rem,5.5vw,5rem)] leading-[.95]`}>{textos.gondolaTitulo}</h2>
        </div>
        <Link to={config.catalogPath} className="dc-aparece inline-flex min-h-11 items-center gap-2 text-sm font-bold text-(--kt-accent-comercial) transition hover:gap-3">Ver todas las categorías<ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      {categorias.isPending ? <div className="mx-auto max-w-7xl px-4 sm:px-6"><Esqueleto cantidad={4} /></div>
        : categorias.isError ? <div className="mx-auto max-w-7xl px-4 sm:px-6"><ErrorConsulta mensaje="No pudimos cargar las categorías." query={categorias} /></div>
        : familias.length === 0 ? <div className="mx-auto max-w-7xl px-4 sm:px-6"><p className="rounded-[1.75rem] border border-dashed border-(--kt-border) p-6 text-sm text-(--kt-ink-soft)">Las categorías estarán disponibles próximamente.</p></div>
        : <div className={`snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:thin] ${topeGondola}`}>
          <ul className={`dc-fila-entra flex w-max gap-3 py-3 sm:gap-4 ${margenGondola}`}>
            {familias.slice(0, FAMILIAS_VISIBLES).map((f, i) => {
              const tono = TONOS_FAMILIA[i % TONOS_FAMILIA.length];
              return <li key={f.id}><Link to={config.catalogPath + "?categoria=" + f.id} className={`${tarjetaFamilia} ${tono.tarjeta}`}>
                <span aria-hidden="true" className={`text-xs font-bold tracking-[.14em] ${tono.numero}`}>{String(i + 1).padStart(2, "0")}</span>
                <span className={`${titulo} break-words text-[1.75rem] leading-tight sm:text-[2.1rem]`}>{f.nombre}</span>
              </Link></li>;
            })}
            <li><Link to={config.catalogPath} className={`${tarjetaFamilia} bg-(--kt-accent-comercial-soft) text-(--kt-accent-comercial-hover)`}>
              <ArrowRight size={20} aria-hidden="true" />
              <span className={`${titulo} text-[1.75rem] leading-tight sm:text-[2.1rem]`}>Ver todo</span>
            </Link></li>
          </ul>
        </div>}
      {palabras.length > 0 && <div aria-hidden="true" className="mt-3 overflow-hidden sm:mt-4">
        <div className="dc-fila-corre flex w-max gap-3 sm:gap-4">
          {[...palabras, ...palabras].map((p, i) => <span key={i} className={`kt-display whitespace-nowrap rounded-full px-6 py-3 text-2xl font-bold tracking-[-.02em] sm:px-10 sm:py-4 sm:text-[2.75rem] ${TONOS_PALABRA[i % TONOS_PALABRA.length]}`}>{p}</span>)}
        </div>
      </div>}
    </section>}

    {textos.relato && <div className="bg-white px-4 py-20 sm:px-6 sm:py-28">
      <p className="kt-display mx-auto max-w-5xl text-[clamp(1.9rem,4.6vw,4.1rem)] font-bold leading-[1.12] tracking-[-.03em]"><span className="dc-pinta">{textos.relato}</span></p>
    </div>}

    {puedeVer && <OfertasDestacadas ofertas={ofertas} />}

    {puedeVer && <section aria-labelledby="home-productos" className="px-4 py-12 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-7"><div><p className="dc-section-kicker">{textos.productosEtiqueta}</p><h2 id="home-productos" className="kt-display mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{textos.productosTitulo}</h2></div><Link to={config.catalogPath} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-(--kt-petrol) transition hover:gap-3">Explorar catálogo<ArrowRight size={16} aria-hidden="true" /></Link></div>
        {categorias.isPending ? <Esqueleto cantidad={4} />
          : categorias.isError ? <ErrorConsulta mensaje="No pudimos cargar los productos." query={categorias} />
          : destacadas.length === 0 ? catalogoVacio
          : <FilasPorFamilia familias={destacadas} porFamilia={textos.productosPorFamilia} visitante={visitante} publicAccess={config.publicCatalog && !isAuth} vacio={catalogoVacio} />}
      </div>
    </section>}

    {config.enabled && <section aria-labelledby="home-cierre" className="px-4 pb-20 pt-6 sm:px-6 sm:pb-28">
      <div className="dc-aparece dc-cierre mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 rounded-[2.5rem] bg-(--kt-petrol) px-7 py-14 text-white sm:p-16 lg:p-24">
        <h2 id="home-cierre" className={`${titulo} max-w-3xl text-[clamp(2.6rem,6vw,5.75rem)] leading-[.92] tracking-[-.045em]`}>{textos.cierreTitulo}</h2>
        <div className="flex flex-wrap gap-3">
          <Link to={config.catalogPath} className="inline-flex min-h-14 items-center rounded-full bg-(--kt-accent-comercial) px-8 font-bold text-white transition hover:bg-(--kt-accent-comercial-hover)">{textos.heroCta}</Link>
          {whatsapp && <a href={whatsapp.href} target="_blank" rel="noreferrer" className="inline-flex min-h-14 items-center gap-2 rounded-full border border-white/30 px-8 font-bold text-white transition hover:border-white"><MessageCircle size={18} aria-hidden="true" />WhatsApp {whatsapp.valor}</a>}
        </div>
      </div>
    </section>}
  </div>;
}

/* Un camión de reparto en carrusel: cruza el recuadro siempre hacia adelante y nunca vuelve (home.css, .dc-ruta).
   El recorrido se mide con el ancho del recuadro, así que sirve igual en celular y en escritorio. */
function Reparto() {
  return <div aria-hidden="true" className="-mx-7 sm:-mx-8">
    <div className="overflow-hidden">
      <div className="dc-ruta"><div className="w-24"><Camion /></div></div>
    </div>
    <div className="mt-1 border-t-2 border-dashed border-(--kt-border)" />
  </div>;
}

function Camion({ rojo }) {
  return <svg viewBox="0 0 96 58" className="block h-auto w-24">
    <rect x="0" y="2" width="62" height="44" rx="6" className={rojo ? "fill-(--kt-accent-comercial)" : "fill-(--kt-petrol)"} />
    <path d="M62 16 H82 L96 32 V46 H62 Z" className="fill-(--kt-teal-500)" />
    <path d="M68 20 H80 L88 30 H68 Z" className="fill-blue-100" />
    <rect x="8" y="12" width="30" height="6" rx="3" className={rojo ? "fill-white" : "fill-(--kt-turquoise)"} />
    <circle cx="20" cy="48" r="9" className="fill-(--kt-night)" /><circle cx="80" cy="48" r="9" className="fill-(--kt-night)" />
    <circle cx="20" cy="48" r="3" className="fill-white" /><circle cx="80" cy="48" r="3" className="fill-white" />
  </svg>;
}

const catalogoVacio = <div className="rounded-2xl border border-dashed border-(--kt-border) bg-white p-6 text-sm text-(--kt-ink-soft)">Estamos preparando el catálogo. Pronto vas a encontrar productos para tu próximo pedido.</div>;

function Esqueleto({ cantidad }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4" role="status" aria-label="Cargando catálogo">{Array.from({ length: cantidad }, (_, i) => <div key={i} className="h-48 animate-pulse rounded-[1.75rem] bg-white motion-reduce:animate-none sm:h-56" />)}</div>;
}

function ErrorConsulta({ mensaje, query }) {
  return <div role="status" className="rounded-2xl border border-(--kt-border) bg-white p-5 text-sm"><p>{mensaje}</p><button type="button" disabled={query.isFetching} onClick={() => query.refetch()} className="mt-2 min-h-11 font-bold text-(--kt-petrol) underline disabled:opacity-50">{query.isFetching ? "Cargando…" : "Reintentar"}</button></div>;
}
