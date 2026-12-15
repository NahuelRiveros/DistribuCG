import { expect, test } from "@playwright/test";
import { ESTILOS } from "../../../core/estilos.js";
import { ESTRUCTURAS, combinarEstructura, resolverEstructura } from "../../../core/estructuras.js";
import * as tema from "../../src/proyecto/config/theme_config.js";

// Lo que eligió el proyecto en theme_config.js: las pruebas esperan eso, así cambiar el diseño no las rompe.
const DEL_PROYECTO = resolverEstructura(combinarEstructura(ESTILOS[tema.estilo]?.estructura, tema.estructura)).valores;
const nombreVariante = (pieza, clave) => ESTRUCTURAS[pieza].variantes[clave].nombre;
/** Cómo se llama el botón de una variante en la vitrina: la del proyecto lleva "(la del proyecto)". */
const botonVariante = (pieza, clave) => nombreVariante(pieza, clave) + (clave === DEL_PROYECTO[pieza] ? " (la del proyecto)" : "");

// KIT-07: la vitrina del kit, con API simulada (solo la sesión). Corre en todos los proyectos: es del core.
async function entrar(page, roles) {
  await page.addInitScript(() => localStorage.setItem("token", "sesion-de-prueba"));
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, PUT, PATCH, DELETE" };
  await page.route((url) => url.pathname.startsWith("/api/"), (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (new URL(route.request().url()).pathname === "/api/auth/me") return route.fulfill({ headers: cors, json: { ok: true, usuario: { id: 1, nombre: "Eva", apellido: "Prueba", roles, permisos: [] } } });
    return route.fulfill({ headers: cors, json: { ok: true, data: [] } });
  });
  // Las tipografías de Google no hacen falta para probar: sin red, la prueba no espera por ellas.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
}

const variable = (page, nombre) => page.evaluate((n) => document.documentElement.style.getPropertyValue(n), nombre);
const sinDesborde = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();

test("KIT-07: muestra las piezas, prueba un estilo y al salir deja el del proyecto", async ({ page }) => {
  await entrar(page, ["super_admin"]);
  await page.goto("/panel/kit");
  await expect(page.getByRole("heading", { name: "Vitrina del kit" })).toBeVisible();
  for (const titulo of ["Botones", "Formulario y campos", "Filtros, lista y páginas", "Ventanas y confirmaciones"]) await expect(page.getByRole("heading", { name: titulo })).toBeVisible();
  const delProyecto = await variable(page, "--kt-teal-700");

  await page.getByRole("button", { name: "Moderno" }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.estilo)).toBe("moderno");
  expect(await variable(page, "--kt-teal-700")).toBe("#2540e8");
  await sinDesborde(page);

  await page.getByRole("button", { name: "El del proyecto" }).click();
  await expect.poll(() => variable(page, "--kt-teal-700")).toBe(delProyecto);

  await page.getByRole("button", { name: "Clásico" }).click();
  await page.getByRole("link", { name: "Link con forma de botón" }).waitFor();
  await page.goto("/panel");
  await expect.poll(() => variable(page, "--kt-teal-700")).toBe(delProyecto);
});

test("KIT-07: el formulario de ejemplo valida y no envía nada", async ({ page }) => {
  await entrar(page, ["super_admin"]);
  const envios = [];
  page.on("request", (r) => r.method() !== "GET" && r.method() !== "OPTIONS" && envios.push(r.url()));
  await page.goto("/panel/kit");
  await page.getByRole("button", { name: "Probar guardar" }).click();
  await expect(page.getByText("Escribí el nombre.")).toBeVisible();
  await page.getByRole("textbox", { name: "Nombre", exact: true }).fill("Casco");
  await page.getByRole("button", { name: "Probar guardar" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Se guardaría: Casco (M)" })).toBeVisible();
  expect(envios).toEqual([]);
});

test("KIT-07: sin ser Administrador del sistema no se entra", async ({ page }) => {
  await entrar(page, ["admin"]);
  await page.goto("/panel/kit");
  await expect(page.getByRole("heading", { name: "Vitrina del kit" })).toHaveCount(0);
});

// EST-10 y EST-11: cada variante de estructura se prueba en la vitrina con su vista previa (en escritorio y en los dos
// celulares, porque esta prueba corre en todos los proyectos de Playwright) y al salir vuelve la del proyecto.
test("EST-10 y EST-11: cada variante de navbar, footer y acceso se ve bien y al salir vuelve la del proyecto", async ({ page }) => {
  await entrar(page, ["super_admin"]);
  await page.goto("/panel/kit");
  const vista = (pieza) => page.locator(`[data-vista-previa="${pieza}"]`);
  const escritorio = (page.viewportSize()?.width ?? 0) >= 1024;

  // Se prueba cada variante y se termina en la del proyecto.
  const enOrden = (pieza) => [...Object.keys(ESTRUCTURAS[pieza].variantes).filter((c) => c !== DEL_PROYECTO[pieza]), DEL_PROYECTO[pieza]];
  for (const clave of enOrden("navbar")) {
    await page.getByRole("button", { name: botonVariante("navbar", clave), exact: true }).click();
    const nav = vista("navbar").getByRole("navigation", { name: "Navegación principal" });
    await expect(nav).toBeVisible();
    await sinDesborde(page);
    if (!escritorio) {
      await vista("navbar").getByRole("button", { name: "Abrir menú" }).click();
      await expect(page.getByRole("navigation", { name: "Navegación móvil" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("navigation", { name: "Navegación móvil" })).toHaveCount(0);
    }
  }
  await page.getByRole("button", { name: botonVariante("navbar", "centrada"), exact: true }).click();
  await expect(vista("navbar").locator("nav > div")).toHaveCount(2); // logo arriba y menú en una segunda fila

  for (const clave of enOrden("footer")) {
    await page.getByRole("button", { name: botonVariante("footer", clave), exact: true }).click();
    await expect(vista("footer").getByRole("link", { name: "Contacto" })).toBeVisible();
    await expect(vista("footer").locator("#contacto")).toHaveCount(1);
    await sinDesborde(page);
  }
  await page.getByRole("button", { name: botonVariante("footer", "simple"), exact: true }).click();
  await expect(vista("footer").getByText("¿Por qué elegirnos?")).toHaveCount(0);

  for (const clave of enOrden("acceso")) {
    await page.getByRole("button", { name: botonVariante("acceso", clave), exact: true }).click();
    await expect(vista("acceso").getByRole("heading", { name: "Ingresá a tu cuenta" })).toBeVisible();
    await expect(vista("acceso").getByRole("link", { name: "Volver al inicio" })).toBeVisible();
    await sinDesborde(page);
  }
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

  // Lo probado no queda: al volver a entrar, la vitrina marca otra vez la del proyecto.
  const otra = DEL_PROYECTO.acceso === "partido" ? "tarjeta" : "partido";
  await page.getByRole("button", { name: botonVariante("acceso", otra), exact: true }).click();
  await page.goto("/panel");
  await page.goto("/panel/kit");
  await expect(page.getByRole("navigation", { name: "Probar ingreso y registro" })
    .getByRole("button", { name: botonVariante("acceso", DEL_PROYECTO.acceso), exact: true })).toHaveAttribute("aria-pressed", "true");
});

// EST-15, EST-16 y EST-20: cada modelo cambia de verdad la forma de botones y campos, trae su navbar, footer y acceso,
// y sin modelo todo vuelve a lo de siempre.
test("EST-15, EST-16 y EST-20: cada modelo cambia botones, campos y estructura, y sin modelo vuelve lo de siempre", async ({ page }) => {
  await entrar(page, ["super_admin"]);
  await page.goto("/panel/kit");
  const boton = page.getByRole("button", { name: "Principal", exact: true });
  const campo = page.getByRole("textbox", { name: "Nombre", exact: true });
  const estilo = (locator, propiedad) => locator.evaluate((el, p) => getComputedStyle(el)[p], propiedad);
  const elegida = (pieza, nombre) => expect(page.getByRole("navigation", { name: `Probar ${pieza}` }).getByRole("button", { name: new RegExp(`^${nombre}`) })).toHaveAttribute("aria-pressed", "true");
  const deSiempre = { radio: await estilo(boton, "borderTopLeftRadius"), borde: await estilo(campo, "borderTopWidth") };
  if (!tema.estilo) expect(deSiempre).toEqual({ radio: "12px", borde: "1px" }); // sin modelo, los de siempre

  const esperado = {
    Minimalista: { mayusculas: "none", radioCampo: "0px", bordeArriba: "0px", navbar: "Línea", footer: "Claro" },
    Moderno: { mayusculas: "none", radioCampo: "14px", bordeArriba: "0px", navbar: "Clásica", footer: "Completo" },
    "Clásico": { mayusculas: "none", radioCampo: "2px", bordeArriba: "1px", navbar: "Centrada", footer: "Simple" },
    Audaz: { mayusculas: "uppercase", radioCampo: "0px", bordeArriba: "2px", navbar: "Oscura", footer: "Completo" },
  };
  for (const [modelo, e] of Object.entries(esperado)) {
    await page.getByRole("navigation", { name: "Probar modelo" }).getByRole("button", { name: modelo, exact: true }).click();
    await expect.poll(() => estilo(boton, "textTransform"), modelo).toBe(e.mayusculas);
    expect(await estilo(campo, "borderTopLeftRadius"), modelo).toBe(e.radioCampo);
    expect(await estilo(campo, "borderTopWidth"), modelo).toBe(e.bordeArriba);
    await elegida("barra de navegación", e.navbar);
    await elegida("pie de página", e.footer);
    await expect(page.locator('[data-vista-previa="navbar"]').getByRole("navigation", { name: "Navegación principal" })).toBeVisible();
    await sinDesborde(page);
  }

  // EST-21: en Audaz el botón se levanta al pasar el mouse; sin modelo no se mueve. En pantallas sin mouse (celular)
  // Tailwind no aplica hover:, así que nada se mueve.
  const conMouse = await page.evaluate(() => matchMedia("(hover: hover)").matches);
  await boton.hover();
  await expect.poll(() => estilo(boton, "translate")).toBe(conMouse ? "-2px -2px" : "none");
  await page.mouse.move(0, 0);

  await page.getByRole("navigation", { name: "Probar modelo" }).getByRole("button", { name: "El del proyecto" }).click();
  await expect.poll(() => estilo(boton, "borderTopLeftRadius")).toBe(deSiempre.radio);
  // Con el modelo del proyecto (o sin modelo), el botón no se mueve, salvo que ese modelo lo mueva (como Audaz).
  if ((ESTILOS[tema.estilo]?.variables["--kt-boton-mover"] ?? "0 0") === "0 0") {
    await boton.hover();
    await expect.poll(() => estilo(boton, "translate")).toMatch(/^(none|0px( 0px)?)$/);
  }
  expect(await estilo(campo, "borderTopWidth")).toBe(deSiempre.borde);
  await elegida("barra de navegación", nombreVariante("navbar", DEL_PROYECTO.navbar));
});
