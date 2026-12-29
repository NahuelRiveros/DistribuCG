/**
 * Contenido fijo del inicio de la tienda, un objeto por cliente (mismo switch que brand_config.js).
 * Las promociones (carrusel y cinta) no van acá: se cargan desde el panel, en "Banners y
 * promociones", con fecha de inicio y fin. El nombre de la empresa sale siempre de brand_config.js.
 * Para un cliente nuevo: sumar una entrada con la misma forma, nunca pisar la de "gc".
 */

import { Package, Truck, Clock, ShieldCheck } from "lucide-react";
import { brandConfig, clienteActivo } from "./brand_config.js";

const clientes = {
  gc: {
    // Portada que arma el rubro (home_tienda.jsx).
    portada: {
      heroTitulo: "Todo para abastecer",
      heroTituloResaltado: "tu negocio.",
      heroSubtitulo: "Explorá nuestros productos, encontrá ofertas y armá tu pedido mayorista o minorista en un solo lugar.",
      heroCta: "Ver catálogo",
    },
    // Diferenciales: recuadros de la portada, con su ícono y su texto.
    valor: [
      { icon: Package, label: "Catálogo completo", texto: "Todas las familias de productos, con sus presentaciones." },
      { icon: Truck, label: "Entrega puntual", texto: "Coordinamos con vos la entrega de tu pedido." },
      { icon: Clock, label: "Stock al día", texto: "En el catálogo ves lo que tenemos a la venta." },
      { icon: ShieldCheck, label: "Pedidos sin sorpresas", texto: "Confirmamos tu nota de pedido antes de prepararla." },
    ],
    // Pie de página { id, icono, label, valor, href }. Los que están entre corchetes no se muestran.
    contactos: [
      { id: "ubicacion", icono: "MapPin", label: "Ubicación", valor: "[Tu dirección acá]", href: "#" },
      { id: "whatsapp", icono: "MessageCircle", label: "WhatsApp", valor: "[Tu número acá]", href: "#" },
      { id: "catalogo", icono: "Package", label: "Catálogo online", valor: "Mirá los productos y armá tu pedido", href: "/distribuidora/catalogo" },
    ],
    // Familias con fila propia en el inicio, en este orden (nombre tal como está en el catálogo).
    // Vacío o las que no existan: se completan al azar con familias que tienen artículos a la venta,
    // y esa elección cambia una vez por día.
    familiasDestacadas: [],
  },

  // Cliente a definir (ver brand_config.js): completar antes de activarlo.
  moovs: {
    portada: {
      heroTitulo: "[COMPLETAR título]",
      heroTituloResaltado: "",
      heroSubtitulo: "[COMPLETAR qué ofrece el negocio]",
      heroCta: "Ver catálogo",
    },
    valor: [],
    contactos: [],
  },
};

const contenido = clientes[clienteActivo] ?? clientes.gc;

export const HOME_VALOR = contenido.valor;
export const HOME_CONTACTOS = contenido.contactos;

export const HOME_TIENDA = {
  ...contenido.portada,
  buscarPlaceholder: "Producto, marca o código",
  promoEtiqueta: "Ofertas destacadas",
  promoTitulo: "Oportunidades para tu próximo pedido.",
  promoTexto: "Descubrí los productos con precio especial y sumalos a tu compra.",
  promoCta: "Explorar ofertas",
  catalogoEtiqueta: "Nuestro catálogo",
  catalogoTitulo: "Todo en un solo pedido.",
  catalogoTexto: "Descubrí nuestros productos y encontrá lo que necesitás para tu negocio o tu casa.",
  catalogoCta: "Explorar productos",
  familiasEtiqueta: "Encontrá lo que necesitás",
  familiasTitulo: "Comprá por categoría",
  productosEtiqueta: "Seguí explorando",
  productosTitulo: "Productos para tu pedido",
  // Portada en mosaico: recuadro del camión de reparto.
  caminoEtiqueta: "Entrega puntual",
  caminoTitulo: "Tu pedido, en camino.",
  valorEtiqueta: `Por qué ${brandConfig.nombre}`,
  // Góndola: título de las familias y palabras que corren al revés debajo de ellas.
  gondolaTitulo: "Recorré la góndola.",
  palabras: ["Mayorista", "Minorista", "Presentaciones", "Ofertas", "Entrega puntual", "Stock al día", "Un solo pedido"],
  // Frase grande que se pinta al bajar.
  relato: "Buscás por producto, marca o código. Elegís la presentación. Armás tu pedido y te lo confirmamos. Todo en un solo lugar, mayorista o minorista.",
  cierreTitulo: "Armá tu pedido hoy.",
  familiasDestacadas: contenido.familiasDestacadas ?? [],
  cantidadFamilias: 3,
  productosPorFamilia: 8,
};
