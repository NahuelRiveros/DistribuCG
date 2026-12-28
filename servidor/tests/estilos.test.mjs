import test from "node:test";
import assert from "node:assert/strict";

// Estilos de diseño (EST). Spec: docs/specs/core/estilos.md.
const { ESTILOS, VARIABLES_DE_ESTILO } = await import("../../core/estilos.js");

/** Contraste WCAG 2 entre dos colores #rrggbb. */
function contraste(a, b) {
  const luz = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [claro, oscuro] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

test("EST-01 y EST-14: los cuatro modelos existen y definen las mismas variables", () => {
  assert.deepEqual(Object.keys(ESTILOS), ["minimalista", "moderno", "clasico", "audaz"]);
  for (const [codigo, estilo] of Object.entries(ESTILOS)) {
    assert.deepEqual(Object.keys(estilo.variables).sort(), [...VARIABLES_DE_ESTILO].sort(), codigo);
    assert.ok(estilo.nombre && estilo.descripcion, codigo);
    for (const familia of [estilo.fuentes.display, estilo.fuentes.body]) {
      const nombre = familia.match(/'([^']+)'/)[1];
      assert.ok(estilo.google.includes(`family=${nombre.replaceAll(" ", "+")}`), `${codigo}: ${nombre} se carga de Google Fonts`);
    }
  }
});

test("EST-02: cada estilo se lee bien (contraste WCAG AA, 4,5:1; texto principal, 7:1)", () => {
  for (const [codigo, { variables: v }] of Object.entries(ESTILOS)) {
    const pares = [
      ["blanco sobre botón principal", "#ffffff", v["--kt-teal-700"], 4.5],
      ["blanco sobre botón principal al pasar", "#ffffff", v["--kt-petrol"], 4.5],
      ["blanco sobre botón de compra", "#ffffff", v["--kt-accent-comercial"], 4.5],
      ["blanco sobre botón de compra al pasar", "#ffffff", v["--kt-accent-comercial-hover"], 4.5],
      ["texto sobre fondo", v["--kt-ink"], v["--kt-bg"], 7],
      ["texto secundario sobre fondo", v["--kt-ink-soft"], v["--kt-bg"], 4.5],
      ["texto secundario sobre fondo suave", v["--kt-ink-soft"], v["--kt-bg-soft"], 4.5],
      ["gris 500 (texto chico) sobre blanco", v["--color-neutral-500"], "#ffffff", 4.5],
      ["gris 600 sobre gris 50", v["--color-neutral-600"], v["--color-neutral-50"], 4.5],
    ];
    for (const [que, a, b, minimo] of pares) {
      const c = contraste(a, b);
      assert.ok(c >= minimo, `${codigo}: ${que} da ${c.toFixed(2)}:1 (mínimo ${minimo}:1)`);
    }
  }
});

// ── Estructuras: cómo está armada cada pieza (EST-06 a EST-13) ─────────────────────────────────────────────────
const { readFileSync, readdirSync, existsSync, mkdtempSync, cpSync, writeFileSync, rmSync } = await import("node:fs");
const path = await import("node:path");
const { fileURLToPath } = await import("node:url");
const { tmpdir } = await import("node:os");
const { execFileSync } = await import("node:child_process");
const { ESTRUCTURAS, resolverEstructura } = await import("../../core/estructuras.js");
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const APARIENCIA = path.join(raiz, "frontend/src/core/apariencia");
const SELECTOR = { navbar: "navbar/navbar.jsx", footer: "footer/footer.jsx", acceso: "acceso/acceso_layout.jsx" };
const IMPORTS = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["']([^"'\n]+)["']/g;
const leer = (archivo) => readFileSync(archivo, "utf8");
const archivosJs = (carpeta) => readdirSync(carpeta, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && /\.(m?js|jsx)$/.test(e.name)).map((e) => path.join(e.parentPath, e.name));

test("EST-06: sin estructura, o sin una pieza, cada pieza usa su variante por defecto (la de siempre)", () => {
  const porDefecto = { navbar: "clasica", footer: "completo", acceso: "tarjeta" };
  for (const vacia of [undefined, null, {}]) assert.deepEqual(resolverEstructura(vacia), { valores: porDefecto, avisos: [] });
  assert.deepEqual(resolverEstructura({ navbar: "centrada" }), { valores: { ...porDefecto, navbar: "centrada" }, avisos: [] });
  assert.deepEqual(resolverEstructura({ navbar: "centrada", footer: "simple", acceso: "partido" }).valores, { navbar: "centrada", footer: "simple", acceso: "partido" });
});

test("EST-07: una variante o pieza que no existe se avisa con las opciones y se usa la por defecto", () => {
  const { valores, avisos } = resolverEstructura({ navbar: "lateral", pie: "simple", footer: "simple" });
  assert.equal(valores.navbar, "clasica");
  assert.equal(valores.footer, "simple");
  assert.equal(avisos.length, 2);
  assert.match(avisos[0], /"lateral".*clasica, centrada/);
  assert.match(avisos[1], /"pie".*navbar, footer, acceso/);
  assert.equal(resolverEstructura("centrada").avisos.length, 1);
  assert.equal(resolverEstructura("centrada").valores.navbar, "clasica");
  // La web muestra los avisos en la consola, sin cortar la página.
  assert.match(leer(path.join(APARIENCIA, "elegir_variante.js")), /console\.error\(`theme_config\.js: \$\{aviso\}`\)/);
});

test("EST-08: cada variante del catálogo tiene su componente y su lugar en la pieza que elige, y no sobra ninguno", () => {
  for (const [pieza, { porDefecto, variantes, nombre }] of Object.entries(ESTRUCTURAS)) {
    assert.ok(nombre && Object.hasOwn(variantes, porDefecto), pieza);
    const carpeta = path.join(APARIENCIA, pieza, "variantes");
    const archivos = readdirSync(carpeta).filter((a) => a.endsWith(".jsx")).sort();
    assert.deepEqual(archivos, Object.keys(variantes).map((clave) => `${pieza}_${clave}.jsx`).sort(), pieza);
    const selector = leer(path.join(APARIENCIA, SELECTOR[pieza]));
    const mapa = selector.match(/const VARIANTES = \{([^}]+)\}/)[1];
    for (const [clave, v] of Object.entries(variantes)) {
      assert.ok(v.nombre && v.descripcion, `${pieza}.${clave}`);
      assert.match(mapa, new RegExp(`\\b${clave}:`), `${SELECTOR[pieza]} tiene "${clave}"`);
      assert.match(selector, new RegExp(`from "\\./variantes/${pieza}_${clave}\\.jsx"`));
    }
  }
});

test("EST-09: las variantes solo dibujan: no leen la configuración del menú, del footer ni los permisos", () => {
  const prohibidos = /navbar_config|footer_config|home_config|brand_config|modulos_activos|navbar_permissions|auth_context/;
  const problemas = [];
  for (const pieza of Object.keys(ESTRUCTURAS)) {
    for (const archivo of archivosJs(path.join(APARIENCIA, pieza, "variantes"))) {
      for (const [, spec] of leer(archivo).matchAll(IMPORTS)) if (prohibidos.test(spec)) problemas.push(`${path.basename(archivo)} → ${spec}`);
    }
  }
  assert.deepEqual(problemas, []);
  // La lógica está una sola vez, en el hook de cada pieza.
  assert.match(leer(path.join(APARIENCIA, "navbar/use_navbar.js")), /filtrarNavbarPorRol\(navbar_config, usuario\)/);
  assert.match(leer(path.join(APARIENCIA, "footer/use_footer.js")), /footer_config/);
});

test("EST-10: lo que ninguna variante puede perder está fuera de ellas", () => {
  const navbar = leer(path.join(APARIENCIA, SELECTOR.navbar));
  assert.match(navbar, /Saltar al contenido/);
  assert.match(navbar, /<NavbarMobile /);
  for (const archivo of archivosJs(path.join(APARIENCIA, "navbar/variantes"))) assert.match(leer(archivo), /aria-label="Navegación principal"/, archivo);
  for (const archivo of archivosJs(path.join(APARIENCIA, "footer/variantes"))) {
    const texto = leer(archivo);
    assert.match(texto, /id="contacto"/, `${archivo}: "Contacto" y el botón de arrepentimiento llevan ahí`);
    assert.match(texto, /<LinksAyuda /, `${archivo}: los links que pide la ley`);
  }
  for (const archivo of archivosJs(path.join(APARIENCIA, "acceso/variantes"))) assert.equal(leer(archivo).match(/<Titulo /g)?.length, 1, `${archivo}: un solo título`);
});

test("EST-12: fuera de su pieza nadie importa una variante, y lo de apariencia ya no está en controls/", () => {
  const problemas = [];
  for (const archivo of archivosJs(path.join(raiz, "frontend/src"))) {
    for (const [, spec] of leer(archivo).matchAll(IMPORTS)) {
      if (!spec.includes("/variantes/")) continue;
      const destino = path.resolve(path.dirname(archivo), spec);
      if (path.dirname(path.dirname(destino)) !== path.dirname(archivo)) problemas.push(`${path.relative(raiz, archivo)} → ${spec}`);
    }
  }
  assert.deepEqual(problemas, []);
  for (const viejo of ["controls/layout/navbar", "controls/layout/footer.jsx", "controls/acceso/auth_layout.jsx", "controls/config/aplicar_estilo.js", "controls/config/apply_brand_theme.js"]) {
    assert.equal(existsSync(path.join(raiz, "frontend/src/core", viejo)), false, viejo);
  }
});

function nuevoProyecto(...args) {
  const carpeta = mkdtempSync(path.join(tmpdir(), "core_estructura_"));
  try {
    for (const parte of ["core", "scripts", "plantilla_proyecto"]) cpSync(path.join(raiz, parte), path.join(carpeta, parte), { recursive: true });
    writeFileSync(path.join(carpeta, "package.json"), '{"type":"module"}');
    let salida;
    try {
      salida = { ok: true, texto: execFileSync(process.execPath, ["scripts/nuevo_proyecto.mjs", ...args], { cwd: carpeta, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
    } catch (error) {
      salida = { ok: false, texto: String(error.stderr) };
    }
    const tema = path.join(carpeta, "frontend/src/proyecto/config/theme_config.js");
    return { ...salida, tema: existsSync(tema) ? leer(tema) : null };
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

test("EST-13: nuevo_proyecto --estructura la escribe en theme_config.js y rechaza lo que no existe", () => {
  const bien = nuevoProyecto("--estilo", "moderno", "--estructura", "navbar=centrada, acceso=partido");
  assert.ok(bien.ok, bien.texto);
  assert.match(bien.tema, /export const estructura = \{ navbar: "centrada", acceso: "partido" \};/);
  assert.match(bien.tema, /export const estilo = "moderno";/);

  const sin = nuevoProyecto();
  assert.match(sin.tema, /export const estructura = null;/, "sin --estructura, la de siempre");

  for (const [valor, error] of [["navbar=lateral", /No existe la variante "lateral".*clasica, centrada/], ["pie=simple", /No existe la pieza "pie"/], ["navbar", /no se entiende/]]) {
    const mal = nuevoProyecto("--estructura", valor);
    assert.equal(mal.ok, false, valor);
    assert.match(mal.texto, error);
    assert.equal(mal.tema, null, `${valor}: no crea nada`);
  }
});

// ── Modelos completos: forma de los controles y estructura de cada modelo (EST-14 a EST-19) ──────────────────────
const { combinarEstructura } = await import("../../core/estructuras.js");
const KIT = path.join(raiz, "frontend/src/core/controls/ui");
const VARIABLES_DE_CONTROLES = ["--kt-boton-radio", "--kt-boton-peso", "--kt-boton-mayusculas", "--kt-boton-versalitas", "--kt-boton-espaciado", "--kt-boton-sombra",
  "--kt-pestana-radio", "--kt-campo-radio", "--kt-campo-borde", "--kt-campo-borde-color", "--kt-campo-fondo",
  "--kt-tarjeta-radio", "--kt-tarjeta-borde", "--kt-tarjeta-borde-color", "--kt-tarjeta-sombra",
  "--kt-boton-sombra-hover", "--kt-boton-mover", "--kt-titulo-espaciado", "--kt-titulo-mayusculas"];

test("EST-14: cada modelo trae la forma de los controles y una estructura válida", () => {
  for (const [codigo, modelo] of Object.entries(ESTILOS)) {
    for (const nombre of VARIABLES_DE_CONTROLES) assert.ok(modelo.variables[nombre], `${codigo}: ${nombre}`);
    assert.deepEqual(Object.keys(modelo.estructura).sort(), Object.keys(ESTRUCTURAS).sort(), codigo);
    assert.deepEqual(resolverEstructura(modelo.estructura).avisos, [], codigo);
  }
  // Cada modelo arma la página distinto: no hay dos con la misma estructura y forma de botón.
  const firmas = Object.values(ESTILOS).map((m) => JSON.stringify([m.estructura, m.variables["--kt-boton-radio"]]));
  assert.equal(new Set(firmas).size, firmas.length);
});

test("EST-15: sin modelo, las variables de controles valen lo de siempre (definidas en index.css)", () => {
  const css = leer(path.join(raiz, "frontend/src/index.css"));
  const raizCss = css.slice(css.indexOf(":root {"), css.indexOf("@theme {"));
  const esperados = {
    "--kt-boton-radio": "var(--radius-xl)", "--kt-boton-peso": "700", "--kt-boton-mayusculas": "none", "--kt-pestana-radio": "9999px",
    "--kt-campo-radio": "var(--radius-xl)", "--kt-campo-borde": "1px", "--kt-campo-fondo": "#ffffff",
    "--kt-tarjeta-radio": "var(--radius-2xl)", "--kt-tarjeta-borde": "1px",
  };
  for (const nombre of VARIABLES_DE_CONTROLES) assert.match(raizCss, new RegExp(`${nombre}:\\s*[^;]+;`), nombre);
  for (const [nombre, valor] of Object.entries(esperados)) assert.match(raizCss, new RegExp(`${nombre}:\\s*${valor.replace(/[()]/g, "\\$&")};`), nombre);
});

test("EST-16: las piezas del kit toman la forma de las variables, no de esquinas o bordes escritos a mano", () => {
  const estilos = leer(path.join(KIT, "estilos.js"));
  const base = estilos.match(/const BASE = "([^"]+)"/)[1];
  assert.doesNotMatch(base, /\brounded-(xl|lg|2xl|full)\b/);
  for (const v of ["--kt-boton-radio", "--kt-boton-peso", "--kt-boton-mayusculas", "--kt-boton-sombra"]) assert.ok(base.includes(v), v);
  for (const archivo of ["campos/input_field.jsx", "campos/select_field.jsx", "campos/textarea_field.jsx", "campos/combobox_field.jsx"]) {
    const texto = leer(path.join(KIT, archivo));
    assert.match(texto, /CAMPO_FORMA/, archivo);
    assert.doesNotMatch(texto, /rounded-xl border (?:border-(?:gray|slate)-300|px-)/, `${archivo}: el campo sin la forma escrita a mano`);
  }
  const usa = { "campos/quantity_input.jsx": "--kt-campo-radio", "listas/pestanas.jsx": "--kt-pestana-radio", "campos/selector_opciones.jsx": "--kt-boton-radio", "ventanas/modal.jsx": "--kt-tarjeta-radio", "pantalla/pantalla_panel.jsx": "TARJETA_FORMA" };
  for (const [archivo, variable] of Object.entries(usa)) assert.ok(leer(path.join(KIT, archivo)).includes(variable), `${archivo} usa ${variable}`);
});

test("EST-17: la estructura del proyecto cambia solo las piezas que nombra, encima de la del modelo", () => {
  const delModelo = ESTILOS.audaz.estructura;
  assert.deepEqual(combinarEstructura(delModelo, undefined), delModelo);
  assert.deepEqual(combinarEstructura(delModelo, { footer: "simple" }), { ...delModelo, footer: "simple" });
  assert.equal(combinarEstructura(undefined, undefined), null);
  assert.equal(combinarEstructura(delModelo, "centrada"), "centrada", "un valor raro pasa para que se avise");
  assert.deepEqual(resolverEstructura(combinarEstructura(delModelo, { footer: "simple" })).valores, { navbar: "oscura", footer: "simple", acceso: "partido" });
  assert.match(leer(path.join(APARIENCIA, "elegir_variante.js")), /combinarEstructura\(ESTILOS\[tema\.estilo\]\?\.estructura, tema\.estructura\)/);
});

test("EST-18: las variantes nuevas (navbar línea y oscura, footer claro) usan los tonos compartidos", () => {
  assert.ok(ESTRUCTURAS.navbar.variantes.linea && ESTRUCTURAS.navbar.variantes.oscura && ESTRUCTURAS.footer.variantes.claro);
  const oscura = leer(path.join(APARIENCIA, "navbar/variantes/navbar_oscura.jsx"));
  assert.match(oscura, /<NavbarAcciones nav=\{nav\} oscura \/>/);
  assert.match(oscura, /TONOS_BARRA\.oscura/);
  assert.match(leer(path.join(APARIENCIA, "navbar/variantes/navbar_linea.jsx")), /TONOS_BARRA\.linea/);
  assert.match(leer(path.join(APARIENCIA, "footer/variantes/footer_claro.jsx")), /<TonoFooter value="claro">/);
});

test("EST-19: en cada modelo se ven los campos y se lee lo de las variantes nuevas", () => {
  for (const [codigo, { variables: v }] of Object.entries(ESTILOS)) {
    // Un campo con borde (o solo con la línea de abajo) se distingue del fondo: 3:1 (WCAG 1.4.11).
    if (v["--kt-campo-borde"] !== "0") {
      const c = contraste(v["--kt-campo-borde-color"], v["--kt-campo-fondo"]);
      assert.ok(c >= 3, `${codigo}: borde del campo sobre su fondo da ${c.toFixed(2)}:1`);
    }
    const pares = [
      ["navbar oscura: texto blanco sobre el fondo de marca", "#ffffff", v["--kt-night"], 4.5],
      ["footer claro: texto principal sobre fondo suave", v["--kt-ink"], v["--kt-bg-soft"], 7],
      ["footer claro: íconos sobre fondo suave", v["--kt-teal-700"], v["--kt-bg-soft"], 3],
    ];
    for (const [que, a, b, minimo] of pares) {
      const c = contraste(a, b);
      assert.ok(c >= minimo, `${codigo}: ${que} da ${c.toFixed(2)}:1 (mínimo ${minimo}:1)`);
    }
  }
});

// ── Diseño de los modelos: personalidad y variantes pulidas (EST-21 a EST-23) ─────────────────────────────────────
test("EST-21: títulos y botones tienen personalidad por modelo, y sin modelo valen lo de siempre", () => {
  const css = leer(path.join(raiz, "frontend/src/index.css"));
  const raizCss = css.slice(css.indexOf(":root {"), css.indexOf("@theme {"));
  for (const [nombre, valor] of Object.entries({ "--kt-boton-sombra-hover": "var(--kt-boton-sombra)", "--kt-boton-mover": "0 0", "--kt-titulo-espaciado": "normal", "--kt-titulo-mayusculas": "none" })) {
    assert.match(raizCss, new RegExp(`${nombre}:\\s*${valor.replace(/[()]/g, "\\$&")};`), nombre);
  }
  // Los títulos van en la capa components: una clase de Tailwind escrita en el título le gana al modelo.
  assert.match(css, /@layer components \{\s*\.kt-display \{ letter-spacing: var\(--kt-titulo-espaciado\); text-transform: var\(--kt-titulo-mayusculas\); \}/);
  // Con "reducir movimiento", el botón no se desplaza.
  assert.match(css, /prefers-reduced-motion: reduce\)[^@]*--kt-boton-mover: 0 0 !important/);
  const base = leer(path.join(KIT, "estilos.js")).match(/const BASE = "([^"]+)"/)[1];
  for (const clase of ["not-disabled:hover:shadow-(--kt-boton-sombra-hover)", "not-disabled:hover:[translate:var(--kt-boton-mover)]", "not-disabled:active:[translate:0_0]"]) assert.ok(base.includes(clase), clase);
  // Cada modelo tiene su idea: ninguna tipografía repetida entre modelos ni las que se ven en todos lados.
  const familias = Object.values(ESTILOS).map((m) => m.fuentes.display);
  assert.equal(new Set(familias).size, familias.length);
  for (const { fuentes } of Object.values(ESTILOS)) assert.doesNotMatch(`${fuentes.display} ${fuentes.body}`, /'(Inter|Roboto|Arial|Space Grotesk)'/);
});

test("EST-22: el acento sobre oscuro se lee sobre el fondo de marca en cada modelo", () => {
  for (const [codigo, { variables: v }] of Object.entries(ESTILOS)) {
    const c = contraste(v["--kt-accent-on-dark"], v["--kt-night"]);
    assert.ok(c >= 4.5, `${codigo}: acento sobre oscuro da ${c.toFixed(2)}:1`);
  }
});

test("EST-23: las variantes pulidas usan su forma, y las por defecto se ven como siempre", () => {
  const tonos = leer(path.join(APARIENCIA, "navbar/navbar_style.js"));
  assert.match(tonos, /hover:after:scale-x-100/, "línea: subrayado animado");
  assert.match(tonos, /motion-reduce:after:transition-none/);
  assert.match(leer(path.join(APARIENCIA, "navbar/variantes/navbar_centrada.jsx")), /TONOS_BARRA\.editorial/, "centrada: links de texto, como una revista");
  assert.match(leer(path.join(APARIENCIA, "footer/variantes/footer_claro.jsx")), /tienda\.catalogo/, "claro: link al catálogo");
  assert.match(leer(path.join(APARIENCIA, "acceso/variantes/acceso_partido.jsx")), /kt-grano/);
  // La tarjeta de acceso toma la forma del modelo; sin modelo, 1rem × 1,5 = las esquinas de siempre (rounded-3xl).
  assert.match(leer(path.join(APARIENCIA, "acceso/variantes/acceso_tarjeta.jsx")), /rounded-\[calc\(var\(--kt-tarjeta-radio\)\*1\.5\)\]/);
  assert.match(leer(path.join(raiz, "frontend/src/index.css")), /--kt-tarjeta-radio:\s*var\(--radius-2xl\);/);
  // Las por defecto (las de DistribuCG) siguen con su forma: navbar de pastillas y footer completo.
  assert.doesNotMatch(leer(path.join(APARIENCIA, "navbar/variantes/navbar_clasica.jsx")), /TONOS_BARRA/);
});

test("EST-24: el diseño se elige en un solo bloque de theme_config.js, y usarMarca = false deja el modelo tal cual", () => {
  const tema = leer(path.join(raiz, "frontend/src/proyecto/config/theme_config.js"));
  for (const nombre of ["estilo", "estructura", "usarMarca"]) assert.match(tema, new RegExp(`export const ${nombre} =`), nombre);
  // Las opciones están escritas al lado, con los nombres que existen.
  for (const clave of Object.keys(ESTILOS)) assert.ok(tema.includes(`"${clave}"`), clave);
  for (const { variantes } of Object.values(ESTRUCTURAS)) for (const clave of Object.keys(variantes)) assert.ok(tema.includes(`"${clave}"`), clave);
  const aplicar = leer(path.join(APARIENCIA, "aplicar_apariencia.js"));
  assert.match(aplicar, /const marca = tema\.usarMarca !== false;/, "sin usarMarca, la marca va encima como siempre");
  assert.match(aplicar, /marca \? tema\.themeConfig/);
  assert.equal(aplicar.match(/if \(marca && brandConfig\.fuentes/g)?.length, 2, "las tipografías de la marca, también");
  assert.match(leer(path.join(raiz, "plantilla_proyecto/frontend/src/proyecto/config/theme_config.js")), /export const usarMarca = true;/);
});

test("EST-25: cada variante del navbar tiene su voz en escritorio y en el celular: letra, íconos y diseño", async () => {
  const estilos = leer(path.join(APARIENCIA, "navbar/navbar_style.js"));
  // El archivo de estilos solo arma textos de clases: se puede importar en node.
  const { TONOS_BARRA, MOVIL } = await import(new URL(`file:///${path.join(APARIENCIA, "navbar/navbar_style.js").replaceAll("\\", "/")}`));
  assert.deepEqual(Object.keys(MOVIL).sort(), Object.keys(ESTRUCTURAS.navbar.variantes).sort(), "un menú de celular por variante");
  const usa = { clasica: "pastillas", centrada: "editorial", linea: "linea", oscura: "oscura" };
  for (const [variante, tono] of Object.entries(usa)) {
    const archivo = leer(path.join(APARIENCIA, `navbar/variantes/navbar_${variante}.jsx`));
    if (tono !== "pastillas") assert.match(archivo, new RegExp(`TONOS_BARRA\\.${tono}\\b`), variante);
    for (const voz of [TONOS_BARRA[tono], MOVIL[variante]]) {
      assert.ok(voz.icono && typeof voz.icono.ver === "boolean", `${variante}: dice si muestra íconos`);
      if (voz.icono.ver) assert.ok(voz.icono.trazo > 0 && voz.icono.tamano >= 16, `${variante}: grosor y tamaño del ícono`);
      for (const clave of ["link", "activo", "inactivo"]) assert.ok(voz[clave], `${variante}: ${clave}`);
    }
  }
  // Las voces se distinguen: cada variante cambia la letra o los íconos, no solo el color.
  const firmas = Object.values(MOVIL).map((v) => JSON.stringify([v.icono, /kt-display/.test(v.link), /uppercase/.test(v.link)]));
  assert.equal(new Set(firmas).size, firmas.length);
  // La clásica (la de DistribuCG) se ve como siempre.
  assert.deepEqual(TONOS_BARRA.pastillas.icono, { ver: true, trazo: 1.8, tamano: 18 });
  assert.match(estilos, /clasica: \{\s*panel: "!bg-\(--kt-bg-soft\)", lista: "space-y-2",\s*link: UI_NAVBAR\.mobile_link/);
  // El menú del celular recibe la voz de la variante elegida, y los links la usan.
  assert.match(leer(path.join(APARIENCIA, "navbar/navbar.jsx")), /voz=\{MOVIL\[clave\] \?\? MOVIL\.clasica\}/);
  assert.match(leer(path.join(APARIENCIA, "navbar/piezas/navbar_link.jsx")), /strokeWidth=\{icono\.trazo\}/);
});

test("EST-26: cada footer tiene su voz (títulos, links e íconos) y el acceso partido muestra los diferenciales con íconos", async () => {
  const { VOCES_FOOTER } = await import(new URL(`file:///${path.join(APARIENCIA, "footer/footer_voces.js").replaceAll("\\", "/")}`));
  assert.deepEqual(Object.keys(VOCES_FOOTER).sort(), Object.keys(ESTRUCTURAS.footer.variantes).sort(), "una voz por variante");
  for (const [variante, voz] of Object.entries(VOCES_FOOTER)) {
    assert.ok(voz.titulo && voz.link && typeof voz.icono?.ver === "boolean", variante);
    if (variante !== "completo") assert.match(leer(path.join(APARIENCIA, `footer/variantes/footer_${variante}.jsx`)), new RegExp(`<VozFooter value="${variante}">`), variante);
  }
  const firmas = Object.values(VOCES_FOOTER).map((v) => JSON.stringify([v.titulo, v.icono]));
  assert.equal(new Set(firmas).size, firmas.length, "las voces se distinguen");
  // El completo (el de siempre) sigue igual: títulos en mayúsculas chicas e íconos de 15 px.
  assert.deepEqual(VOCES_FOOTER.completo, { titulo: "text-[11px] font-bold uppercase tracking-[0.15em]", link: "text-sm", icono: { ver: true, trazo: 2, tamano: 15 } });
  // Acceso: el selector pasa los diferenciales (las variantes no leen la configuración, EST-09) y partido los dibuja.
  assert.match(leer(path.join(APARIENCIA, "acceso/acceso_layout.jsx")), /footer_config\.diferenciales/);
  assert.match(leer(path.join(APARIENCIA, "acceso/variantes/acceso_partido.jsx")), /marca\.diferenciales\.map/);
});
