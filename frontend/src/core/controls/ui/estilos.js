// Clases del kit para botones y campos (ficha: docs/specs/core/componentes.md). Para un <Link> o <a>
// con forma de botón; para un <button>, usar <ActionButton variante="…">. Los colores salen del tema
// del proyecto (--kt-*) y la forma, de las variables de controles (--kt-boton-*, --kt-campo-*, EST-15): un modelo
// nuevo cambia esas variables, no estas clases.
// Base, tamaño y variante no repiten propiedades: así no compiten clases de Tailwind entre sí.
const BASE = "inline-flex items-center justify-center gap-2 rounded-(--kt-boton-radio) [font-weight:var(--kt-boton-peso)] [text-transform:var(--kt-boton-mayusculas)] [font-variant-caps:var(--kt-boton-versalitas)] [letter-spacing:var(--kt-boton-espaciado)] shadow-(--kt-boton-sombra) transition not-disabled:hover:shadow-(--kt-boton-sombra-hover) not-disabled:hover:[translate:var(--kt-boton-mover)] not-disabled:active:[translate:0_0] not-disabled:active:shadow-(--kt-boton-sombra) focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const TAMANOS = {
  normal: "min-h-11 px-4 py-2.5 text-sm",
  grande: "min-h-12 px-6 py-3 text-base",
};
const VARIANTES = {
  principal: "bg-(--kt-teal-700) text-white hover:bg-(--kt-petrol)",
  secundario: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
  peligro: "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
  compra: "bg-(--kt-accent-comercial) text-white hover:bg-(--kt-accent-comercial-hover)",
  whatsapp: "bg-[#0B7A3E] text-white hover:bg-[#086132]",
};

/** `variante`: principal, secundario, peligro, compra o whatsapp. `tamano`: normal o grande. */
export const claseBoton = (variante = "principal", tamano = "normal") => `${BASE} ${TAMANOS[tamano]} ${VARIANTES[variante]}`;

export const BOTON_PRIMARIO = claseBoton("principal");
export const BOTON_SECUNDARIO = claseBoton("secundario");
export const BOTON_PELIGRO = claseBoton("peligro");
export const BOTON_COMPRA = claseBoton("compra", "grande");
export const BOTON_WHATSAPP = claseBoton("whatsapp", "grande");

/** Forma de todo campo del kit (InputField, SelectField, TextareaField, ComboboxField): esquinas, bordes y fondo del modelo. */
export const CAMPO_FORMA = "rounded-(--kt-campo-radio) border-solid [border-width:var(--kt-campo-borde)]";
/** Colores de un campo según su estado; el normal toma el borde y el fondo del modelo. */
export const CAMPO_ESTADO = {
  enabled:  "border-(--kt-campo-borde-color) bg-(--kt-campo-fondo) text-gray-900 hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25",
  readOnly: "border-gray-200 bg-gray-50 text-gray-700 cursor-default",
  disabled: "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400",
  error:    "border-red-400 bg-red-50 text-gray-900 focus:border-red-400 focus:ring-2 focus:ring-red-200",
  warning:  "border-amber-400 bg-amber-50 text-gray-900 focus:ring-2 focus:ring-amber-200",
  success:  "border-emerald-400 bg-emerald-50 text-gray-900 focus:ring-2 focus:ring-emerald-200",
};

/** Para un <select> o <input> sueltos; en un formulario, mejor InputField / SelectField. */
export const CAMPO = `min-h-11 w-full ${CAMPO_FORMA} border-(--kt-campo-borde-color) bg-(--kt-campo-fondo) px-3 outline-none focus:border-(--kt-teal-700) focus:ring-2 focus:ring-black/10`;

/** Forma de una tarjeta o ventana del kit (Tarjeta, Modal). */
export const TARJETA_FORMA = "rounded-(--kt-tarjeta-radio) border-solid [border-width:var(--kt-tarjeta-borde)] shadow-(--kt-tarjeta-sombra)";
