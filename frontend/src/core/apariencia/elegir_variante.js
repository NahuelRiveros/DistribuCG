import { useSyncExternalStore } from "react";
import * as tema from "../../proyecto/config/theme_config.js";
import { combinarEstructura, resolverEstructura } from "../../../../core/estructuras.js";
import { ESTILOS } from "../../../../core/estilos.js";

// La estructura del proyecto se resuelve una sola vez al cargar la página (EST-06, EST-07): primero la del modelo
// elegido en `estilo` y encima la `estructura` del proyecto, que cambia solo las piezas que nombra (EST-17). La
// vitrina del kit puede probar otra variante encima (EST-11), sin tocar la configuración: por eso las piezas la leen
// con useVariante.
const { valores: delProyecto, avisos } = resolverEstructura(combinarEstructura(ESTILOS[tema.estilo]?.estructura, tema.estructura));
for (const aviso of avisos) console.error(`theme_config.js: ${aviso}`);

let dePrueba = {};
const oyentes = new Set();
const suscribir = (oyente) => { oyentes.add(oyente); return () => oyentes.delete(oyente); };
const instantanea = () => dePrueba;

/** La variante de una pieza ("navbar", "footer", "acceso"): la de prueba si hay, si no la del proyecto. */
export function useVariante(pieza) {
  const prueba = useSyncExternalStore(suscribir, instantanea);
  return prueba[pieza] ?? delProyecto[pieza];
}

/** Solo para la vitrina: prueba una variante (o vuelve a la del proyecto con null). */
export function probarVariante(pieza, clave) {
  dePrueba = { ...dePrueba, [pieza]: clave || undefined };
  for (const oyente of oyentes) oyente();
}

export const estructuraDelProyecto = delProyecto;
