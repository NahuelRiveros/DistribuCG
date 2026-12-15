import { useFooter } from "./use_footer.js";
import { useVariante } from "../elegir_variante.js";
import FooterCompleto from "./variantes/footer_completo.jsx";
import FooterSimple from "./variantes/footer_simple.jsx";
import FooterClaro from "./variantes/footer_claro.jsx";

// Una entrada por variante de core/estructuras.js (EST-08).
const VARIANTES = { completo: FooterCompleto, simple: FooterSimple, claro: FooterClaro };

export default function Footer() {
  const datos = useFooter();
  const Variante = VARIANTES[useVariante("footer")] ?? FooterCompleto;
  return <Variante datos={datos} />;
}
