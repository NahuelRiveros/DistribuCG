import { Buffer } from "node:buffer";
import { test, expect } from "@playwright/test";
import { permisosConfig, permisosEfectivos } from "../../../core/permisos_config.js";
import { clientConfig } from "../../../proyecto/client_config.js";
// Como /auth/me: los roles con los permisos que reciben por defecto (lo tildado al instalar).
const porDefecto = (rol) => permisosConfig.permisos.filter((p) => p.porDefecto.includes(rol)).map((p) => p.codigo);
const conPermisos = (usuario) => ({ ...usuario, permisos: permisosEfectivos(usuario.roles, usuario.roles.flatMap(porDefecto)) });
const product = { id: 1, nombre: "Arroz largo fino", marca: "Marca de prueba", categoria: { id: 1, nombre: "Almacén" }, variedades: [{ id: 11, nombre: "Paquete 1 kg", precio: 1200, controla_stock: true, cantidad: 200, iva_porcentaje: 21 }] };
// Reemplaza el script de Google: el botón falso entrega una credencial de prueba, sin internet.
const GOOGLE_FALSO = `window.google = { accounts: { id: {
  initialize(config) { window.__google = config; },
  renderButton(el) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Continuar con Google";
    b.onclick = () => window.__google.callback({ credential: "credencial-de-prueba" }); el.replaceChildren(b); },
} } };`;
async function mockApi(page, initialCart = []) {
  await page.route("https://accounts.google.com/gsi/client", (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: GOOGLE_FALSO }));
  let cart = initialCart;
  const updates = [];
  let submitted = [];
  await page.route((url) => url.pathname.startsWith("/api/"), async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api/, "");
    const method = request.method();
    const body = request.postDataJSON();
    let data = { ok: true, data: [] };
    if (path === "/distribuidora/productos") data = { ok: true, data: [{ ...product, id: url.searchParams.get("pagina") === "2" ? 2 : 1 }], total: 25, total_paginas: 2 };
    else if (path.startsWith("/distribuidora/productos/")) data = { ok: true, data: product };
    else if (path === "/distribuidora/catalogos/categorias") data = { ok: true, data: [{ id: 1, nombre: "Almacén", padre_id: null, cantidad_productos: 1 }] };
    else if (path === "/auth/login") data = { ok: true, token: "mock-session" };
    else if (path === "/auth/me") data = { ok: true, usuario: conPermisos({ usuario_id: 7, nombre: "Ana", apellido: "Cliente", roles: ["cliente"] }) };
    else if (path === "/auth/register") data = { ok: true };
    else if (path === "/banners") data = { ok: true, data: { carrusel: [], cinta: [] } };
    else if (path === "/distribuidora/carrito/merge") {
      cart = body.items.map((i) => ({ ...i, item_id: 50, nombre: product.nombre, variante: "Paquete 1 kg", precio: 1200, precio_al_agregar: 1200, stock_disponible: 200, activo: true, variante_disponible: true }));
      data = { ok: true, data: cart };
    } else if (path === "/distribuidora/carrito") data = { ok: true, data: cart };
    else if (path.startsWith("/distribuidora/carrito/items/") && method === "PUT") {
      updates.push(body.cantidad);
      await new Promise((r) => setTimeout(r, 250));
      const id = Number(path.split("/").at(-1));
      cart = cart.map((i) => i.item_id === id ? ({ ...i, cantidad: body.cantidad }) : i); data = { ok: true, data: cart };
    } else if (path.startsWith("/distribuidora/carrito/items/") && method === "DELETE") { cart = cart.filter((i) => i.item_id !== Number(path.split("/").at(-1))); data = { ok: true, data: cart }; }
    else if (path === "/distribuidora/mi-perfil") data = { ok: true, data: { nombre: "Ana", apellido: "Cliente", celular: "11 2345-6789", cuit: "20-12345678-9", direccion: "Av. Prueba 123", provincia: "Buenos Aires", localidad: "La Plata", completo: true } };
    else if (path === "/distribuidora/notas-pedido" && method === "POST") { submitted.push(body); cart = []; data = { ok: true, data: { id: 123, total: body.expectedItems[0].cantidad * 1200 } }; }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(data) });
  });
  return { submitted, updates };
}
async function noOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
}
test("catálogo público, paginación y carrito visibles", async ({ page }, info) => {
  await mockApi(page);
  await page.goto("/distribuidora/catalogo");
  await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver carrito, 0 unidades" })).toBeVisible();
  await noOverflow(page);
  if (info.project.name !== "desktop") {
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("link", { name: "Crear cuenta", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(page.getByRole("button", { name: "Abrir menú" })).toBeFocused();
  }
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(page).toHaveURL(/pagina=2/);
  await expect(page.getByText("Página 2 de 2")).toBeVisible();
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(page.getByRole("link", { name: "Ver carrito, 1 unidades" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: "Ver carrito, 1 unidades" })).toBeVisible();
});
test("el cliente conserva carrito al registrarse y confirma la cantidad guardada", async ({ page }) => {
  const api = await mockApi(page);
  await page.goto("/distribuidora/catalogo");
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(page.getByRole("link", { name: "Ver carrito, 1 unidades" })).toBeVisible();
  await page.getByRole("link", { name: "Ver carrito, 1 unidades" }).click();
  await noOverflow(page);
  await expect(page.getByRole("button", { name: "Quitar Arroz largo fino" })).toBeVisible();
  await page.getByRole("button", { name: "Continuar con el pedido" }).click();
  await expect(page).toHaveURL(/login\?returnTo=/);
  await page.getByRole("link", { name: "Crear cuenta", exact: true }).click();
  await page.getByLabel(/^Nombre/).fill("Ana");
  await page.getByLabel(/^Apellido/).fill("Cliente");
  await page.getByLabel(/^Email/).fill("ana@example.test");
  await page.getByLabel(/^Contraseña/).fill("Clave1234");
  await page.getByLabel(/^Confirmar contraseña/).fill("Clave1234");
  await page.getByRole("button", { name: "Crear cuenta y continuar" }).click();
  await expect(page).toHaveURL(/distribuidora\/carrito$/);
  const quantity = page.getByRole("spinbutton", { name: "Cantidad de Arroz largo fino" });
  await expect(quantity).toHaveValue("1");
  await quantity.fill("12");
  await quantity.press("Tab");
  await expect(page.getByRole("button", { name: "Continuar con el pedido" })).toBeEnabled();
  await page.getByRole("button", { name: "Continuar con el pedido" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("12 × Arroz largo fino");
  await page.getByRole("button", { name: "Enviar pedido", exact: true }).click();
  await expect(page.getByRole("heading", { name: "¡Pedido #123 enviado!" })).toBeVisible();
  expect(api.submitted).toHaveLength(1);
  expect(api.submitted[0].expectedItems[0].cantidad).toBe(12);
  // Recién enviado, los datos para transferir ya están a la vista junto con la subida del comprobante.
  const pago = page.getByRole("region", { name: "Pago por transferencia" });
  await expect(pago.getByText("$ 14.400,00")).toBeVisible();
  await expect(pago.getByRole("button", { name: "Copiar CBU" })).toBeVisible();
  await expect(pago.getByText("Adjuntar comprobante")).toBeVisible();
  await noOverflow(page);
});
test("inicia sesión con nombre de usuario y muestra el error de credenciales", async ({ page }) => {
  await mockApi(page);
  const enviados = [];
  let rechazar = true;
  await page.route("**/api/auth/login", async (route) => {
    enviados.push(route.request().postDataJSON());
    if (rechazar) {
      rechazar = false;
      return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ ok: false, codigo: "CREDENCIALES_INVALIDAS", mensaje: "Email, usuario o contraseña incorrectos" }) });
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, token: "mock-session" }) });
  });
  await page.goto("/login");
  await page.getByLabel(/^Email o usuario/).fill("ana.cliente");
  await page.getByLabel(/^Contraseña/).fill("mala");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByText("Email, usuario o contraseña incorrectos")).toBeVisible();
  await noOverflow(page);
  await page.getByLabel(/^Contraseña/).fill("Clave1234");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/distribuidora\/catalogo/);
  expect(enviados).toEqual([{ identificador: "ana.cliente", password: "mala" }, { identificador: "ana.cliente", password: "Clave1234" }]);
});
test("registro con usuario opcional muestra si ya está en uso y valida el formato", async ({ page }) => {
  await mockApi(page);
  const registros = [];
  await page.route("**/api/auth/register", async (route) => {
    const body = route.request().postDataJSON();
    registros.push(body);
    const repetido = body.nombre_usuario === "ana";
    await route.fulfill({ status: repetido ? 400 : 201, contentType: "application/json", body: JSON.stringify(repetido ? { ok: false, codigo: "NOMBRE_USUARIO_DUPLICADO", mensaje: "Ese usuario ya está en uso. Probá con otro." } : { ok: true }) });
  });
  await page.goto("/register");
  await page.getByLabel(/^Nombre/).fill("Ana");
  await page.getByLabel(/^Apellido/).fill("Cliente");
  await page.getByLabel(/^Email/).fill("ana@example.test");
  await page.getByLabel(/^Usuario/).fill("ana cliente");
  await page.getByLabel(/^Contraseña/).fill("Clave1234");
  await page.getByLabel(/^Confirmar contraseña/).fill("Clave1234");
  await page.getByRole("button", { name: "Crear cuenta y continuar" }).click();
  await expect(page.getByText("Solo se permiten letras, números, punto, guion y guion bajo")).toBeVisible();
  expect(registros).toHaveLength(0);
  await page.getByLabel(/^Usuario/).fill("ana");
  await page.getByRole("button", { name: "Crear cuenta y continuar" }).click();
  await expect(page.getByText("Ese usuario ya está en uso. Probá con otro.")).toBeVisible();
  await noOverflow(page);
  await page.getByLabel(/^Usuario/).fill("Ana.Cliente");
  await page.getByRole("button", { name: "Crear cuenta y continuar" }).click();
  await expect(page).toHaveURL(/distribuidora\/catalogo/);
  expect(registros.map((r) => r.nombre_usuario)).toEqual(["ana", "Ana.Cliente"]);
});
test("continuar con Google envía la credencial, muestra errores y si Google no carga ofrece reintentar", async ({ page }) => {
  await mockApi(page);
  const enviados = [];
  let rechazar = true;
  await page.route("**/api/auth/google", async (route) => {
    enviados.push(route.request().postDataJSON());
    if (rechazar) {
      rechazar = false;
      return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ ok: false, codigo: "GOOGLE_EMAIL_NO_VERIFICADO", mensaje: "Tu cuenta de Google no tiene el email verificado. Ingresá con email y contraseña." }) });
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, token: "mock-session" }) });
  });
  let googleCaido = true;
  await page.route("https://accounts.google.com/gsi/client", (route) => {
    if (googleCaido) { googleCaido = false; return route.abort(); }
    return route.fallback();
  });
  await page.goto("/login");
  await expect(page.getByText("No pudimos cargar el botón de Google")).toBeVisible();
  await page.getByRole("button", { name: "Reintentar" }).click();
  await page.getByRole("button", { name: "Continuar con Google" }).click();
  await expect(page.getByText("Tu cuenta de Google no tiene el email verificado")).toBeVisible();
  await noOverflow(page);
  await page.getByRole("button", { name: "Continuar con Google" }).click();
  await expect(page).toHaveURL(/distribuidora\/catalogo/);
  expect(enviados).toEqual([{ credencial: "credencial-de-prueba" }, { credencial: "credencial-de-prueba" }]);
});
test("cliente de Google sin apellido completa sus datos en el primer pedido", async ({ page }, info) => {
  await mockApi(page, [{ producto_id: 1, variedad_id: 11, cantidad: 2, item_id: 50, nombre: product.nombre, variante: "Paquete 1 kg", precio: 1200, precio_al_agregar: 1200, stock_disponible: 200, activo: true, variante_disponible: true }]);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  const guardados = [];
  let perfil = { nombre: "Gise", apellido: "", celular: "", cuit: null, direccion: null, provincia: null, localidad: null, completo: false };
  await page.route("**/api/distribuidora/mi-perfil", async (route) => {
    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON();
      guardados.push(body);
      perfil = { ...body, completo: true };
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: perfil }) });
  });
  await page.route("**/api/ubicacion/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, data: [{ id: 6, nombre: "Buenos Aires" }] }) }));
  await page.goto("/distribuidora/carrito");
  await expect(page.getByText("Completá tus datos antes de enviar.")).toBeVisible();
  await page.getByRole("button", { name: "Continuar con el pedido" }).click();
  const modal = page.getByRole("dialog");
  await expect(modal.getByRole("heading", { name: "Tus datos para el pedido" })).toBeVisible();
  await expect(modal.getByLabel(/^Nombre/)).toHaveValue("Gise");
  await modal.getByRole("button", { name: "Guardar datos" }).click();
  // Con datos faltantes no se guarda nada y el formulario sigue abierto.
  await expect(modal).toBeVisible();
  expect(guardados).toHaveLength(0);
  await modal.getByLabel(/^Apellido/).fill("Google");
  await modal.getByLabel(/^Celular/).fill("11 2345-6789");
  await modal.getByLabel(/^Dirección/).fill("Calle 1 234");
  await modal.getByLabel(/^Provincia/).selectOption("Buenos Aires");
  await modal.getByLabel(/^Localidad/).selectOption("Buenos Aires");
  // Como monotributista hace falta un CUIT válido; consumidor final acepta DNI.
  await modal.getByLabel(/^Condición frente al IVA/).selectOption("monotributista");
  await modal.getByLabel(/^CUIT/).fill("20-12345678-9");
  await modal.getByRole("button", { name: "Guardar datos" }).click();
  await expect(modal.getByRole("alert")).toContainText("Revisá el último número");
  expect(guardados).toHaveLength(0);
  await modal.getByLabel(/^Condición frente al IVA/).selectOption("consumidor_final");
  await expect(modal.getByLabel(/^CUIT o DNI/)).toBeVisible();
  await modal.getByLabel(/^CUIT o DNI/).fill("30123456");
  await noOverflow(page);
  await modal.getByLabel(/^Condición frente al IVA/).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("datos-fiscales.png") });
  await modal.getByRole("button", { name: "Guardar datos" }).click();
  await expect(page.getByText("Gise Google · 11 2345-6789")).toBeVisible();
  expect(guardados[0]).toMatchObject({ nombre: "Gise", apellido: "Google", celular: "11 2345-6789", condicion_iva: "consumidor_final", cuit: "30123456", provincia: "Buenos Aires" });
});
const RESUMEN_PANEL = {
  pedidos: {
    por_estado: { pendiente: 3, en_curso: 2, entregado: 9, cancelada: 1 },
    por_cobrar: { saldo: 4500, pedidos: 4 },
    ventas: { hoy: { pedidos: 2, monto: 2400 }, mes: { pedidos: 14, monto: 98000 } },
    ultimos: [{ id: 123, estado: "pendiente", estado_pago: "pendiente", total: 2400, fecha_alta: "2026-10-15T12:00:00Z", cliente: "Ana Cliente" }],
  },
  stock: { sin_stock: 6, productos_activos: 40, ejemplos_sin_stock: [{ id: 11, producto: "Arroz largo fino", presentacion: "Paquete 1 kg" }] },
};
// Así responde el servidor a staff y vendedor: cantidades sí, montos no.
const PEDIDOS_SIN_MONTOS = { ...RESUMEN_PANEL.pedidos, por_cobrar: null, ventas: null };
async function entrarComo(page, roles, resumen = RESUMEN_PANEL) {
  await mockApi(page);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { ok: true, usuario: conPermisos({ usuario_id: 8, nombre: "Eva", roles }) } }));
  const pedidosResumen = [];
  await page.route("**/api/distribuidora/panel/resumen", (route) => { pedidosResumen.push(1); return route.fulfill({ json: { ok: true, data: resumen } }); });
  return pedidosResumen;
}
// En celular el menú lateral se abre con ☰; en escritorio está siempre visible.
async function menuPanel(page) {
  if ((page.viewportSize()?.width ?? 0) < 1024) await page.getByRole("button", { name: "Abrir menú del panel" }).click();
  return page.getByRole("navigation", { name: "Menú del panel" });
}
test("supervisor entra al panel desde el navbar y ve dashboard y menú de su rol", async ({ page }, info) => {
  await entrarComo(page, ["supervisor"], { ...RESUMEN_PANEL, pedidos: PEDIDOS_SIN_MONTOS });
  await page.goto("/");
  if (info.project.name === "desktop") {
    await expect(page.getByRole("button", { name: /Distribuidora · Gestión/ })).toHaveCount(0);
    await page.getByRole("link", { name: "Panel de gestión" }).click();
  } else await page.goto("/panel");
  await expect(page).toHaveURL(/\/panel$/);
  await expect(page.getByRole("heading", { name: "Hola, Eva" })).toBeVisible();
  await expect(page.getByText("Saldo por cobrar")).toHaveCount(0); // montos solo para admin/super_admin
  await expect(page.getByText("Ventas de hoy")).toHaveCount(0);
  await expect(page.getByText("6 presentación(es) sin stock")).toBeVisible();
  await expect(page.getByText("Pedido #123 · Ana Cliente")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toHaveCount(0); // sin el footer de la tienda
  await noOverflow(page);
  const menu = await menuPanel(page);
  await expect(menu.getByRole("link", { name: "Artículos", exact: true })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Personal" })).toHaveCount(0);           // solo admin
  await expect(menu.getByRole("link", { name: "Módulos habilitados" })).toHaveCount(0); // solo super_admin
  await menu.getByRole("link", { name: "Notas de pedido" }).click();
  await expect(page).toHaveURL(/distribuidora\/admin\/notas-pedido$/);
  await expect(page.getByRole("heading", { name: "Notas de pedido", exact: true })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Menú del panel" })).toHaveCount(0);
});
test("vendedor ve solo pedidos; cliente no tiene panel; error del resumen ofrece reintentar", async ({ page }) => {
  await entrarComo(page, ["vendedor"], { pedidos: PEDIDOS_SIN_MONTOS, stock: null });
  await page.goto("/panel");
  await expect(page.getByText("Pedido #123 · Ana Cliente")).toBeVisible();
  await expect(page.getByText("Saldo por cobrar")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Stock" })).toHaveCount(0);
  const menu = await menuPanel(page);
  await expect(menu.getByRole("link", { name: "Notas de pedido" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Artículos", exact: true })).toHaveCount(0);

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await entrarComo(page, ["cliente"]);
  await page.goto("/panel");
  await expect(page).not.toHaveURL(/\/panel/);
  await expect(page.getByRole("link", { name: "Panel de gestión" })).toHaveCount(0);

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await entrarComo(page, ["admin"]);
  // Falla (también el reintento automático) hasta que el usuario toca "Reintentar".
  let fallar = true;
  await page.route("**/api/distribuidora/panel/resumen", (route) => fallar ? route.fulfill({ status: 500, json: { ok: false } }) : route.fallback());
  await page.goto("/panel");
  await expect(page.getByText("No pudimos cargar el resumen.")).toBeVisible();
  fallar = false;
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByText("Saldo por cobrar")).toBeVisible();
  await expect(page.getByText("$ 4.500,00")).toBeVisible();

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await entrarComo(page, ["super_admin"], { pedidos: RESUMEN_PANEL.pedidos, stock: null });
  await page.goto("/panel");
  await expect(page.getByText("Ventas de hoy")).toBeVisible();
});
const ARTICULO = { id: 519, nombre: "9 de Oro Agridulce 20x200g", marca: "Cañuela", activo: true, categoria_id: 3, categoria: { id: 3, nombre: "Galletitas en gral" },
  variedades: [{ id: 51, precio: 1200, iva_porcentaje: 21, controla_stock: true, cantidad: 30, stock_minimo: 50, cod_ref: "000519", codigo_barras: "7790040001230", unidad_medida: "PAQUETE", unidad_bulto: "CAJA", unidades_por_bulto: 20, fecha_cambio_precio: "2026-05-26T12:00:00Z" }] };
async function gestionArticulos(page) {
  await entrarComo(page, ["supervisor"]);
  const pedidos = [];
  const guardados = [];
  await page.route("**/api/distribuidora/productos**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/marcas")) return route.fulfill({ json: { ok: true, data: ["Cañuela", "X5"] } });
    if (route.request().method() === "POST") { guardados.push(route.request().postDataJSON()); return route.fulfill({ status: 201, json: { ok: true, data: ARTICULO } }); }
    pedidos.push(Object.fromEntries(url.searchParams));
    return route.fulfill({ json: { ok: true, data: [ARTICULO], total: 1, pagina: 1, total_paginas: 1 } });
  });
  await page.route("**/api/distribuidora/catalogos/categorias", (route) => route.fulfill({ json: { ok: true, data: [{ id: 1, nombre: "Almacén", padre_id: null, cantidad_productos: 0 }, { id: 3, nombre: "Galletitas en gral", padre_id: 1, cantidad_productos: 1 }] } }));
  return { pedidos, guardados };
}
test("rol sin permiso de precios: carga artículos en $0 y no ve ajustes, listas ni importación", async ({ page }) => {
  const { guardados } = await gestionArticulos(page);
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { ok: true, usuario: { usuario_id: 9, nombre: "Rafa", roles: ["repositor"], permisos: ["productos.editar"] } } }));
  await page.goto("/distribuidora/admin/productos");
  await expect(page.getByRole("heading", { name: "Artículos", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ajuste masivo" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Ajustar precio de/ })).toHaveCount(0);
  await menuPanel(page);
  await expect(page.getByRole("link", { name: "Listas de precios" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Importar productos" })).toHaveCount(0);
  await page.goto("/distribuidora/admin/productos/nuevo");
  await page.getByRole("combobox", { name: /^Categoría/ }).fill("galle");
  await page.getByRole("option", { name: /Galletitas en gral/ }).click();
  await page.getByRole("tab", { name: /Precios/ }).click();
  await expect(page.getByLabel(/^Precio final/)).toBeDisabled();
  await expect(page.getByLabel(/^Precio final/)).toHaveValue("0");
  await expect(page.getByText("Tu rol no puede cambiar precios")).toBeVisible();
  await page.getByRole("tab", { name: /Datos generales/ }).click();
  await page.getByLabel(/^Descripción del artículo/).fill("Lavandina X5 1 lt");
  await page.getByRole("button", { name: "Guardar artículo" }).click();
  await expect.poll(() => guardados.length).toBe(1);
  expect([guardados[0].precio, guardados[0].precio_anterior]).toEqual([0, null]);
  await noOverflow(page);
});

test("roles y permisos: dependencias al tildar, guardar juntos, crear y borrar roles", async ({ page }, info) => {
  await entrarComo(page, ["admin"]);
  const porDefectoDe = (rol) => permisosConfig.permisos.filter((p) => p.porDefecto.includes(rol)).map((p) => p.codigo);
  const roles = [
    { id: 1, codigo: "admin", nombre: "Administrador", permisos: permisosConfig.permisos.map((p) => p.codigo), editable: false, borrable: false, usuarios: 1 },
    { id: 2, codigo: "supervisor", nombre: "Supervisor", permisos: porDefectoDe("supervisor"), editable: true, borrable: false, usuarios: 2 },
    { id: 3, codigo: "vendedor", nombre: "Vendedor", permisos: porDefectoDe("vendedor"), editable: true, borrable: false, usuarios: 1 },
    { id: 4, codigo: "repositor", nombre: "Repositor", permisos: [], editable: true, borrable: true, usuarios: 0 },
    { id: 5, codigo: "cajero", nombre: "Cajero", permisos: [], editable: true, borrable: true, usuarios: 3 },
  ];
  const cambios = [];
  // Solo la API: un patrón con comodines también atraparía el módulo src/api/permisos_api.js.
  await page.route((url) => url.pathname.startsWith("/api/permisos"), (route) => {
    const request = route.request();
    const ruta = new URL(request.url()).pathname.replace("/api/permisos", "");
    if (request.method() === "GET") {
      // Como la API: sin los roles por defecto, que son internos.
      const permisos = permisosConfig.permisos.map((p) => Object.fromEntries(Object.entries(p).filter(([clave]) => clave !== "porDefecto")));
      return route.fulfill({ json: { ok: true, data: { grupos: permisosConfig.grupos, permisos, roles } } });
    }
    cambios.push({ metodo: request.method(), ruta, body: request.postDataJSON() });
    if (request.method() === "PUT") roles.find((r) => `/roles/${r.id}` === ruta).permisos = request.postDataJSON().permisos;
    if (request.method() === "DELETE") roles.splice(roles.findIndex((r) => `/roles/${r.id}` === ruta), 1);
    if (request.method() === "POST") roles.push({ id: 6, codigo: "deposito", nombre: "Depósito", permisos: [], editable: true, borrable: true, usuarios: 0 });
    return route.fulfill({ json: { ok: true, mensaje: "Listo", data: { id: 6, codigo: "deposito", nombre: "Depósito" } } });
  });
  await page.goto("/admin/permisos");
  await expect(page.getByRole("heading", { name: "Roles y permisos" })).toBeVisible();
  // En el celular se edita un rol a la vez con un selector; desde tablets, la grilla completa.
  const movil = await page.getByLabel("Rol a editar").isVisible();
  const elegir = async (rol) => { if (movil) await page.getByLabel("Rol a editar").selectOption({ label: rol }); };
  const casilla = (permiso, rol) => page.getByLabel(`${permiso} para ${rol}`).locator("visible=true");
  // El administrador tiene todo y no se edita.
  await elegir("Administrador");
  await expect(casilla("Ver pedidos", "Administrador")).toBeChecked();
  await expect(casilla("Ver pedidos", "Administrador")).toBeDisabled();
  // Tildar "Registrar cobros" suma "Ver pedidos": sin él no hay pantalla donde cobrar.
  await elegir("Repositor");
  await casilla("Registrar cobros", "Repositor").check();
  await expect(casilla("Ver pedidos", "Repositor")).toBeChecked();
  // Destildar "Ver pedidos" saca lo que depende de él.
  await elegir("Vendedor");
  await casilla("Ver pedidos", "Vendedor").uncheck();
  await expect(casilla("Cambiar estados", "Vendedor")).not.toBeChecked();
  await expect(page.getByRole("status")).toContainText("Cambios sin guardar en Vendedor, Repositor");
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath("permisos.png"), fullPage: true });
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("button", { name: "Guardar cambios" })).toHaveCount(0);
  expect(cambios.filter((c) => c.metodo === "PUT")).toEqual([
    { metodo: "PUT", ruta: "/roles/3", body: { permisos: [] } },
    { metodo: "PUT", ruta: "/roles/4", body: { permisos: ["pedidos.ver", "cobros.gestionar"] } },
  ]);
  // Solo se borra un rol creado en el panel y sin personas.
  await expect(page.getByRole("button", { name: /Eliminar el rol Vendedor/ }).locator("visible=true")).toHaveCount(0);
  await elegir("Cajero");
  await expect(page.getByRole("button", { name: /No se puede eliminar Cajero/ }).locator("visible=true")).toBeDisabled();
  await elegir("Repositor");
  await page.getByRole("button", { name: "Eliminar el rol Repositor" }).locator("visible=true").click();
  await page.getByRole("button", { name: "Eliminar", exact: true }).click();
  const opcionesORoles = () => movil ? page.getByLabel("Rol a editar").locator("option") : page.getByRole("columnheader");
  await expect(opcionesORoles().filter({ hasText: "Repositor" })).toHaveCount(0);
  await page.getByLabel("Nuevo rol").fill("Depósito");
  await page.getByRole("button", { name: "Crear rol" }).click();
  await expect(opcionesORoles().filter({ hasText: "Depósito" })).toHaveCount(1);
  expect(cambios.filter((c) => c.metodo !== "PUT")).toEqual([
    { metodo: "DELETE", ruta: "/roles/4", body: null },
    { metodo: "POST", ruta: "/roles", body: { nombre: "Depósito" } },
  ]);
});

test("artículos: tabla con código, bultos y stock bajo; filtros en la dirección; ficha con pestañas", async ({ page }) => {
  const { pedidos, guardados } = await gestionArticulos(page);
  await page.goto("/distribuidora/admin/productos");
  await expect(page.getByRole("heading", { name: "Artículos", exact: true })).toBeVisible();
  const listado = page.getByRole("region", { name: "Listado de artículos" });
  await expect(listado.getByText("000519").locator("visible=true").first()).toBeVisible();
  await expect(listado.getByText("Cañuela · Caja x 20 paquetes").locator("visible=true").first()).toBeVisible();
  await expect(listado.getByText("Stock bajo · mín. 50").locator("visible=true").first()).toBeVisible();
  await expect(listado.getByText("= 1 caja + 10 paquetes").locator("visible=true").first()).toBeVisible();
  await noOverflow(page);

  await page.getByLabel(/^Stock/).selectOption("bajo_minimo");
  await expect(page).toHaveURL(/stock=bajo_minimo/);
  await expect.poll(() => pedidos.at(-1)?.stock).toBe("bajo_minimo");

  await page.getByRole("button", { name: "Nuevo artículo" }).first().click();
  // La ficha es una página propia que recuerda los filtros para volver.
  await expect(page).toHaveURL(/\/distribuidora\/admin\/productos\/nuevo\?volver=/);
  const ficha = page;
  await ficha.getByLabel(/^Descripción del artículo/).fill("Lavandina X5 al 25% 1 lt");
  await page.getByRole("link", { name: "Volver" }).click();
  await expect(page.getByRole("dialog", { name: "Tenés cambios sin guardar" })).toBeVisible();
  await page.getByRole("button", { name: "Seguir editando" }).click();
  await expect(page).toHaveURL(/productos\/nuevo/);
  await ficha.getByPlaceholder("Ej: 000519").fill("002982");
  await ficha.getByRole("button", { name: "Guardar artículo" }).click();
  // Sin familia ni precio no se envía: queda en la pestaña con datos faltantes.
  await expect(ficha.getByRole("tab", { name: /Datos generales/ })).toHaveAttribute("aria-selected", "true");
  await ficha.getByRole("combobox", { name: /^Categoría/ }).fill("galle");
  await ficha.getByRole("option", { name: /Galletitas en gral/ }).click();
  await ficha.getByRole("button", { name: "Guardar artículo" }).click();
  await expect(ficha.getByRole("tab", { name: /Precios/ })).toHaveAttribute("aria-selected", "true");
  // PRE-62: precio neto $1.000 + 30 % + IVA 21 % = precio final $1.573 (pesos enteros).
  await ficha.getByLabel(/^Precio neto/).fill("1000");
  await ficha.getByLabel(/^Rentabilidad %/).fill("30");
  await expect(ficha.getByText("Precio final (lo que ve el cliente): $ 1.573")).toBeVisible();
  await expect(ficha.getByText("ganás $ 300")).toBeVisible();
  await noOverflow(page);
  await ficha.getByRole("tab", { name: "Stock y unidades" }).click();
  await ficha.getByLabel(/^Se vende por/).selectOption("BOTELLA");
  await ficha.getByLabel(/^Unidades por bulto/).fill("12");
  await expect(ficha.getByText("1 caja = 12 botellas")).toBeVisible();
  await noOverflow(page);
  await ficha.getByRole("button", { name: "Guardar artículo" }).click();
  await expect(page).toHaveURL(/\/distribuidora\/admin\/productos\?stock=bajo_minimo$/);
  expect(guardados).toHaveLength(1);
  expect(guardados[0]).toMatchObject({ categoria_id: 3, nombre: "Lavandina X5 al 25% 1 lt", cod_ref: "002982", precio: 1573, modo_precio: "costo", costo_neto: 1000, rentabilidad: 30, unidad_medida: "BOTELLA", unidad_bulto: "CAJA", unidades_por_bulto: 12 });
});
test("lista de carga: elegir pedidos, ver artículos por familia en bultos y sueltos e imprimir", async ({ page }) => {
  await entrarComo(page, ["vendedor"]);
  const persona = { nombre: "Ana", apellido: "Cliente" };
  await page.route("**/api/distribuidora/notas-pedido/todas**", (route) => route.fulfill({ json: { ok: true, total: 2, totalPages: 1, page: 1, data: [
    { id: 12, estado: "en_curso", total: 5000, fecha_alta: "2026-10-15T12:00:00Z", localidad: "Formosa", usuario: { persona } },
    { id: 15, estado: "en_curso", total: 2600, fecha_alta: "2026-10-15T13:00:00Z", localidad: "Las Lomitas", usuario: { persona } },
  ] } }));
  const pedidosLista = [];
  await page.route("**/api/distribuidora/notas-pedido/lista-carga**", (route) => {
    pedidosLista.push(new URL(route.request().url()).searchParams.get("ids"));
    return route.fulfill({ json: { ok: true, data: { comprobantes: [12, 15], totales: { articulos: 2, unidades: 35, bultos: 2 }, familias: [
      { id: 33, nombre: "Limpieza", articulos: [
        { producto_id: 1, variedad_id: 1, codigo: "002982", descripcion: "Lavandina X5 al 25% 1 lt", cantidad: 26, bultos: 2, sueltos: 2, unidades_por_bulto: 12, unidad_bulto: "CAJA" },
        { producto_id: 2, variedad_id: 2, codigo: "002967", descripcion: "Jabón tocador Lux x3", cantidad: 9, bultos: 0, sueltos: 9, unidades_por_bulto: 1, unidad_bulto: "CAJA" },
      ] }] } } });
  });
  await page.addInitScript(() => { window.__impresiones = 0; window.print = () => { window.__impresiones += 1; }; });
  await page.goto("/distribuidora/admin/lista-carga");
  await expect(page.getByRole("button", { name: /Armar lista de carga/ })).toBeDisabled();
  await page.getByText("Elegir todos los de esta página").click();
  await page.getByRole("button", { name: "Armar lista de carga (2 pedidos)" }).click();
  await expect(page).toHaveURL(/pedidos=12(%2C|,)15/);
  const lista = page.getByRole("article", { name: "Artículos a cargar" });
  await expect(lista.getByText("Compuesto por 2 comprobante(s): #12, #15")).toBeVisible();
  await expect(lista.getByRole("columnheader", { name: "Familia: Limpieza" })).toBeVisible();
  const fila = lista.getByRole("row", { name: /002982/ });
  await expect(fila.getByRole("cell").nth(2)).toHaveText("26");
  await expect(fila.getByRole("cell").nth(3)).toHaveText("2");
  await expect(fila.getByRole("cell").nth(4)).toHaveText("2");
  await noOverflow(page);
  await page.getByRole("button", { name: "Imprimir" }).click();
  expect(await page.evaluate(() => window.__impresiones)).toBe(1);
  expect(pedidosLista).toEqual(["12,15"]);
});
test("catálogo: presentación con caja, +1 caja y equivalencia en bultos", async ({ page }) => {
  await mockApi(page);
  const conCaja = { ...product, variedades: [{ ...product.variedades[0], cantidad: 200, unidad_medida: "PAQUETE", unidad_bulto: "CAJA", unidades_por_bulto: 20 }] };
  await page.route((url) => url.pathname === "/api/distribuidora/productos/1", (route) => route.fulfill({ json: { ok: true, data: conCaja } }));
  await page.goto("/distribuidora/catalogo/1");
  await expect(page.getByText(/Caja x 20 paquetes/)).toBeVisible();
  await page.getByRole("button", { name: "+1 caja" }).click();
  await expect(page.getByText("= 1 caja", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "+1 caja" }).click();
  await expect(page.getByText("= 2 cajas", { exact: true })).toBeVisible();
  await noOverflow(page);
});
test("cantidades rápidas en varias líneas conservan el último cambio", async ({ page }) => {
  const row = { item_id: 50, producto_id: 1, variedad_id: 11, cantidad: 1, nombre: "Arroz largo fino", variante: "1 kg", precio: 1200, precio_al_agregar: 1200, stock_disponible: 200, activo: true, variante_disponible: true };
  const api = await mockApi(page, [row, { ...row, item_id: 51, producto_id: 2, variedad_id: 12, nombre: "Fideos" }]);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  await page.goto("/distribuidora/carrito");
  const rice = page.getByRole("spinbutton", { name: "Cantidad de Arroz largo fino" });
  const pasta = page.getByRole("spinbutton", { name: "Cantidad de Fideos" });
  const request = page.waitForRequest((r) => r.method() === "PUT" && r.url().endsWith("/items/50"));
  await rice.fill("4"); await rice.press("Tab"); await request;
  await pasta.fill("8"); await pasta.press("Tab");
  await rice.fill("9"); await rice.press("Tab");
  await expect(page.getByRole("button", { name: "Continuar con el pedido" })).toBeEnabled();
  await expect(rice).toHaveValue("9"); await expect(pasta).toHaveValue("8");
  expect(api.updates).toEqual(expect.arrayContaining([4, 8, 9]));
  await page.getByRole("button", { name: "Continuar con el pedido" }).click();
  await expect(page.getByRole("dialog")).toContainText("9 × Arroz largo fino");
  await expect(page.getByRole("dialog")).toContainText("8 × Fideos");
});

test("cantidad rechazada vuelve al valor guardado y quitar cancela el cambio pendiente", async ({ page }) => {
  const row = { item_id: 50, producto_id: 1, variedad_id: 11, cantidad: 1, nombre: "Arroz largo fino", variante: "1 kg", precio: 1200, precio_al_agregar: 1200, stock_disponible: 200, activo: true, variante_disponible: true };
  const api = await mockApi(page, [row]);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  await page.route("**/api/distribuidora/carrito/items/50", async (route) => {
    if (route.request().method() === "PUT") return route.fulfill({ status: 409, json: { mensaje: "Cambió la disponibilidad" } });
    return route.fallback();
  });
  await page.goto("/distribuidora/carrito");
  const quantity = page.getByRole("spinbutton", { name: "Cantidad de Arroz largo fino" });
  await quantity.fill("9"); await quantity.press("Tab");
  await expect(page.getByRole("alert")).toContainText("Cambió la disponibilidad");
  await expect(quantity).toHaveValue("1");
  await quantity.fill("5"); await quantity.press("Tab");
  await page.getByRole("button", { name: "Quitar Arroz largo fino" }).click();
  await expect(page.getByText("Tu carrito está vacío.", { exact: true })).toBeVisible();
  expect(api.updates).toHaveLength(0);
});

test("una falla de red muestra reintento y nunca catálogo vacío", async ({ page }) => {
  await mockApi(page);
  await page.route("**/api/distribuidora/productos?**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ mensaje: "Temporal" }) }));
  await page.goto("/distribuidora/catalogo");
  await expect(page.getByRole("alert")).toContainText("No pudimos cargar los productos");
  await expect(page.getByRole("button", { name: "Reintentar", exact: true })).toBeVisible();
});

test("staff gestiona notas y registra cobros con historial en cualquier pantalla", async ({ page }, info) => {
  await mockApi(page);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { ok: true, usuario: conPermisos({ usuario_id: 8, nombre: "Eva", roles: ["supervisor"] }) } }));
  const order = { id: 123, estado: "pendiente", estado_pago: "pendiente", total: 2400, monto_pagado: 0, fecha_alta: "2026-09-10T12:00:00Z", cuit: "20-12345678-9", direccion: "Av. Prueba 123", localidad: "La Plata", provincia: "Buenos Aires", usuario: { persona: { nombre: "Ana", apellido: "Cliente", email: "cliente.con.email.largo@example.test" } }, items: [{ id: 1, cantidad: 2, nombre_producto: product.nombre, subtotal: 2400 }], pagos: [], historial_estados: [] };
  const payments = [];
  await page.route("**/api/distribuidora/notas-pedido/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = route.request().postDataJSON();
    if (path.endsWith("/todas")) return route.fulfill({ json: { ok: true, data: [order], page: 1, totalPages: 1, total: 1 } });
    if (path.endsWith("/estado")) {
      order.historial_estados.push({ id: 1, anterior: order.estado, nuevo: body.estado, motivo: body.motivo, fecha: "2026-09-10T13:00:00Z" });
      order.estado = body.estado;
    } else if (path.endsWith("/pagos")) {
      payments.push(body); order.monto_pagado = body.monto; order.estado_pago = "parcial";
      order.pagos.push({ id: 1, monto: body.monto, metodo: body.metodo, registrado_en: "2026-09-10T13:00:00Z", nota: body.nota });
    } else if (path.endsWith("/anular")) {
      order.pagos[0].anulado_en = "2026-09-10T14:00:00Z"; order.pagos[0].anulacion_motivo = body.motivo;
      order.monto_pagado = 0; order.estado_pago = "pendiente";
    }
    return route.fulfill({ json: { ok: true, data: order } });
  });
  await page.goto("/distribuidora/admin/notas-pedido");
  await expect(page.getByRole("heading", { name: "Notas de pedido", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Pedido #123/ }).click();
  await noOverflow(page);
  // PED-75: sin celular cargado no hay botón de WhatsApp.
  await expect(page.getByText("El cliente no tiene celular cargado")).toBeVisible();
  await expect(page.getByRole("link", { name: /Avisarle por WhatsApp/ })).toHaveCount(0);
  // PED-19: un botón principal con el próximo paso; volver atrás queda en "Más opciones".
  await expect(page.getByRole("button", { name: /^Pasar a/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancelar pedido" })).toBeVisible();
  await page.getByRole("button", { name: "Confirmar pedido", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Recibido → Confirmado");
  await page.getByRole("button", { name: "Confirmar cambio", exact: true }).click();
  await expect(page.getByRole("region", { name: "Historial de estados" })).toContainText("Recibido → Confirmado");
  await expect(page.getByRole("button", { name: "Empezar preparación", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Volver a Recibido" })).toBeHidden();
  await page.getByText("Más opciones", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Volver a Recibido" })).toBeVisible();
  await page.getByLabel(/^Importe recibido/).fill("1000");
  await page.getByLabel("Referencia u observación (opcional)").fill("Recibo 001");
  await page.getByRole("button", { name: "Registrar cobro recibido", exact: true }).click();
  await expect(page.getByText("Recibo 001", { exact: true })).toBeVisible();
  expect(payments).toHaveLength(1); expect(payments[0].key).toMatch(/^[a-f0-9-]{36}$/);
  await page.getByRole("button", { name: "Anular registro", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("no realiza una devolución");
  await page.getByLabel(/^Motivo/).fill("Importe cargado por error");
  await page.getByRole("button", { name: "Confirmar cambio", exact: true }).click();
  await expect(page.getByText(/Anulado por Equipo: Importe cargado por error/)).toBeVisible();
  await noOverflow(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath("gestion-pedidos.png"), fullPage: true });
});

test("comprador cancela un pedido recibido y lo vuelve a armar; el confirmado no se puede cancelar", async ({ page }, info) => {
  await mockApi(page);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  const base = { estado_pago: "pendiente", monto_pagado: 0, fecha_alta: "2026-10-20T12:00:00Z", direccion: "Av. Prueba 123", localidad: "La Plata", provincia: "Buenos Aires", pagos: [] };
  const pedidos = [
    { ...base, id: 200, estado: "pendiente", total: 6000, items: [{ id: 1, cantidad: 5, nombre_producto: product.nombre, variedad_nombre: "Paquete 1 kg", subtotal: 6000 }] },
    { ...base, id: 201, estado: "confirmado", total: 1200, items: [{ id: 2, cantidad: 1, nombre_producto: product.nombre, subtotal: 1200 }] },
  ];
  const cancelaciones = [];
  let carrito = [];
  await page.route("**/api/distribuidora/notas-pedido", (route) => route.fulfill({ json: { ok: true, data: pedidos } }));
  for (const p of pedidos) await page.route(`**/api/distribuidora/notas-pedido/${p.id}`, (route) => route.fulfill({ json: { ok: true, data: { ...p, historial_estados: [] } } }));
  await page.route("**/api/distribuidora/carrito", (route) => route.fulfill({ json: { ok: true, data: carrito } }));
  await page.route("**/api/distribuidora/notas-pedido/200/cancelar", (route) => {
    cancelaciones.push(route.request().postDataJSON());
    // El primer intento simula que el equipo lo tomó justo antes; el segundo cancela.
    if (cancelaciones.length === 1) return route.fulfill({ status: 409, json: { ok: false, mensaje: "Probá de nuevo en unos segundos." } });
    pedidos[0].estado = "cancelada";
    carrito = [{ item_id: 60, producto_id: 1, variedad_id: 11, cantidad: 3, nombre: product.nombre, variante: "Paquete 1 kg", precio: 1200, precio_al_agregar: 1200, stock_disponible: 3, activo: true, variante_disponible: true }];
    return route.fulfill({ json: { ok: true, mensaje: "Pedido cancelado. Sus productos volvieron a tu carrito.", data: pedidos[0], omitidos: [{ nombre: "Arroz largo fino (Paquete 1 kg)", pedido: 5, cargado: 3 }] } });
  });
  await page.goto("/distribuidora/mis-pedidos");
  await expect(page.getByRole("heading", { name: "Pedido #201" })).toBeVisible();
  // PED-76: la lista es un resumen; cancelar y el cobro están en el detalle de cada pedido.
  await expect(page.getByRole("button", { name: "Cancelar o cambiar pedido" })).toHaveCount(0);
  // Solo el pedido recibido ofrece cancelar; el confirmado ya está en manos del equipo.
  await page.getByRole("link", { name: "Ver pedido #201" }).click();
  await expect(page.getByRole("heading", { name: "Pedido #201", level: 1 })).toBeVisible();
  await expect(page.getByText("Está confirmado. Lo vamos a preparar para la entrega.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancelar o cambiar pedido" })).toHaveCount(0);
  await page.goto("/distribuidora/mis-pedidos");
  await page.getByRole("link", { name: "Ver pedido #200" }).click();
  await page.getByRole("button", { name: "Cancelar o cambiar pedido" }).click();
  const dialogo = page.getByRole("dialog");
  await expect(dialogo).toContainText("Cancelar pedido #200");
  await dialogo.getByRole("button", { name: "Cancelar y volver a armar" }).click();
  await expect(dialogo).toContainText("Contanos el motivo");
  expect(cancelaciones).toHaveLength(0);
  await dialogo.getByLabel("¿Por qué lo cancelás?").fill("Me olvidé el azúcar");
  await dialogo.getByRole("button", { name: "Cancelar y volver a armar" }).click();
  await expect(dialogo.getByRole("alert")).toContainText("Probá de nuevo en unos segundos.");
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath("cancelar-pedido-dialogo.png") });
  await dialogo.getByRole("button", { name: "Cancelar y volver a armar" }).click();
  await expect(dialogo).toBeHidden();
  expect(cancelaciones[1]).toEqual({ motivo: "Me olvidé el azúcar", volverAlCarrito: true });
  const aviso = page.getByRole("status").filter({ hasText: "Pedido cancelado" });
  await expect(aviso).toContainText("Arroz largo fino (Paquete 1 kg): pediste 5, cargamos 3");
  await expect(aviso.getByRole("link", { name: "Ir al carrito" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancelar o cambiar pedido" })).toHaveCount(0);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath("cancelar-pedido.png"), fullPage: true });
});

const PNG_MINIMO = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16)]);

test("comprador adjunta el comprobante de transferencia, ve el rechazo y lo abre", async ({ page, context }, info) => {
  await mockApi(page);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  const pedido = { id: 300, estado: "confirmado", estado_pago: "pendiente", total: 6000, monto_pagado: 0, fecha_alta: "2026-10-20T12:00:00Z", pagos: [], direccion: "Av. Prueba 123", localidad: "Formosa",
    items: [{ id: 1, cantidad: 5, nombre_producto: product.nombre, subtotal: 6000 }],
    comprobantes: [{ id: 9, nombre_archivo: "transferencia-borrosa.jpg", estado: "rechazado", motivo_rechazo: "No se lee el importe", subido_en: "2026-10-20T13:00:00Z" }] };
  const subidas = [];
  await page.route("**/api/distribuidora/notas-pedido", (route) => route.fulfill({ json: { ok: true, data: [pedido] } }));
  await page.route("**/api/distribuidora/notas-pedido/300", (route) => route.fulfill({ json: { ok: true, data: { ...pedido, historial_estados: [] } } }));
  await page.route("**/api/distribuidora/notas-pedido/300/comprobantes", (route) => {
    subidas.push(route.request().headers()["content-type"]);
    const nuevo = { id: 10, nombre_archivo: "captura.png", estado: "pendiente", subido_en: "2026-10-21T10:00:00Z" };
    pedido.comprobantes.push(nuevo);
    return route.fulfill({ status: 201, json: { ok: true, mensaje: "Recibimos tu comprobante. Lo revisamos y te avisamos por mail.", data: nuevo } });
  });
  await page.route("**/api/distribuidora/notas-pedido/300/comprobantes/9/enlace", (route) => route.fulfill({ json: { ok: true, data: { url: "https://cloudinary.test/comprobante-9.jpg" } } }));
  await context.route("https://cloudinary.test/**", (route) => route.fulfill({ contentType: "text/plain", body: "archivo privado" }));
  await page.goto("/distribuidora/mis-pedidos/300");
  const pago = page.getByRole("region", { name: "Pago por transferencia" });
  await expect(pago.getByText("Motivo: No se lee el importe")).toBeVisible();
  // Los datos para transferir y los productos ya están desplegados: no hace falta abrirlos.
  await expect(pago.getByText("$ 6.000,00")).toBeVisible();
  await expect(page.getByText(/^Entrega:/).first()).toBeVisible();
  // Un tipo de archivo no admitido se avisa sin llegar al servidor.
  await pago.getByLabel("Adjuntar comprobante").setInputFiles({ name: "notas.txt", mimeType: "text/plain", buffer: Buffer.from("hola") });
  await expect(pago.getByRole("alert")).toContainText("Elegí una foto (JPG, PNG o WEBP) o un PDF.");
  expect(subidas).toHaveLength(0);
  await pago.getByLabel("Adjuntar comprobante").setInputFiles({ name: "captura.png", mimeType: "image/png", buffer: PNG_MINIMO });
  await expect(pago.getByRole("status")).toContainText("Recibimos tu comprobante");
  expect(subidas[0]).toMatch(/^multipart\/form-data/);
  await expect(pago.getByText("captura.png")).toBeVisible();
  await expect(page.getByText("Comprobante en revisión")).toBeVisible();
  const [pestana] = await Promise.all([page.waitForEvent("popup"), pago.getByRole("listitem").filter({ hasText: "transferencia-borrosa.jpg" }).getByRole("button", { name: "Ver" }).click()]);
  await expect(pestana).toHaveURL("https://cloudinary.test/comprobante-9.jpg");
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath("comprobante-comprador.png"), fullPage: true });
});

test("PED-75 y PED-77: pestañas por estado, búsqueda por celular y aviso por WhatsApp con el estado", async ({ page }, info) => {
  await mockApi(page);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { ok: true, usuario: conPermisos({ usuario_id: 8, nombre: "Eva", roles: ["supervisor"] }) } }));
  const pedido = { id: 77, estado: "en_curso", estado_pago: "pendiente", total: 2400, monto_pagado: 0, fecha_alta: "2026-11-10T12:00:00Z", direccion: "Av. Prueba 123", localidad: "Formosa",
    usuario: { persona: { nombre: "Ana María", apellido: "Cliente", email: "ana@example.test", celular: "370 412-3456" } }, items: [{ id: 1, cantidad: 2, nombre_producto: product.nombre, subtotal: 2400 }], pagos: [], historial_estados: [] };
  const consultas = [];
  await page.route("**/api/distribuidora/notas-pedido/todas**", (route) => {
    consultas.push(Object.fromEntries(new URL(route.request().url()).searchParams));
    return route.fulfill({ json: { ok: true, data: [pedido], page: 1, totalPages: 1, total: 1 } });
  });
  await page.goto("/distribuidora/admin/notas-pedido");
  const pestanas = page.getByRole("navigation", { name: "Estado del pedido" });
  await expect(pestanas.getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "true");
  await pestanas.getByRole("button", { name: "En preparación" }).click();
  await expect(page).toHaveURL(/estado=en_curso/);
  await expect.poll(() => consultas.at(-1)?.estado).toBe("en_curso");
  await page.getByLabel("Buscar pedidos").fill("412-3456");
  await page.getByLabel("Buscar pedidos").press("Enter");
  await expect.poll(() => consultas.at(-1)?.q).toBe("412-3456");
  await page.getByRole("button", { name: /Pedido #77/ }).click();
  const aviso = page.getByRole("link", { name: "Avisarle por WhatsApp: En preparación" });
  const href = decodeURIComponent(await aviso.getAttribute("href"));
  expect(href).toMatch(/^https:\/\/wa\.me\/5493704123456\?text=/);
  expect(href).toContain("¡Hola Ana! Te escribimos de");
  expect(href).toContain("por tu pedido #77: lo estamos preparando.");
  expect(href).toMatch(/Podés verlo acá: http:\/\/[^/]+\/distribuidora\/mis-pedidos\/77/);
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath("pedidos-pestanas-whatsapp.png"), fullPage: true });
});

test("gestión revisa comprobantes: staff acepta con el importe o rechaza con motivo; el vendedor no cobra", async ({ page }, info) => {
  await mockApi(page);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  let roles = ["supervisor"];
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { ok: true, usuario: conPermisos({ usuario_id: 8, nombre: "Eva", roles }) } }));
  const comprobante = (id, nombre) => ({ id, nombre_archivo: nombre, estado: "pendiente", subido_en: "2026-10-21T10:00:00Z" });
  const pedido = { id: 400, estado: "confirmado", estado_pago: "pendiente", total: 6000, monto_pagado: 0, fecha_alta: "2026-10-20T12:00:00Z", usuario: { persona: { nombre: "Ana", apellido: "Cliente" } },
    items: [], pagos: [], historial_estados: [], comprobantes: [comprobante(1, "pago-parcial.pdf"), comprobante(2, "otro-pago.png")] };
  const acciones = [];
  const filtros = [];
  await page.route("**/api/distribuidora/notas-pedido/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/todas")) { filtros.push(url.searchParams.get("comprobante")); return route.fulfill({ json: { ok: true, data: [pedido], page: 1, totalPages: 1, total: 1 } }); }
    const body = route.request().postDataJSON();
    acciones.push({ ruta: url.pathname.replace("/api/distribuidora/notas-pedido", ""), body });
    if (url.pathname.endsWith("/1/aceptar")) {
      Object.assign(pedido.comprobantes[0], { estado: "aceptado" }); Object.assign(pedido, { monto_pagado: body.monto, estado_pago: "parcial" });
      // PED-24: el cobro queda, pero el pedido no puede avanzar por falta de stock.
      const motivo = "No hay stock suficiente para confirmar. Yerba 1 kg: hay 1, el pedido lleva 3.";
      return route.fulfill({ json: { ok: true, data: pedido, avance: { avanzo: false, motivo }, mensaje: "Cobro registrado, pero no se pudo confirmar. " + motivo } });
    }
    if (url.pathname.endsWith("/2/rechazar")) Object.assign(pedido.comprobantes[1], { estado: "rechazado", motivo_rechazo: body.motivo });
    return route.fulfill({ json: { ok: true, data: pedido } });
  });
  await page.goto("/distribuidora/admin/notas-pedido");
  await page.getByLabel("Comprobante").selectOption("por_revisar");
  await expect.poll(() => filtros.at(-1)).toBe("por_revisar");
  await page.getByRole("button", { name: /Pedido #400/ }).click();
  const seccion = page.getByRole("region", { name: "Comprobantes de transferencia" });
  await expect(seccion).toContainText("2 para revisar");
  await seccion.getByRole("listitem").filter({ hasText: "pago-parcial.pdf" }).getByRole("button", { name: "Aceptar y registrar cobro" }).click();
  const dialogo = page.getByRole("dialog");
  await expect(dialogo.getByLabel(/^Importe acreditado/)).toHaveValue("6000");
  await dialogo.getByLabel(/^Importe acreditado/).fill("2500");
  await dialogo.getByRole("button", { name: "Aceptar y registrar cobro" }).click();
  await expect(dialogo).toBeHidden();
  expect(acciones[0]).toEqual({ ruta: "/400/comprobantes/1/aceptar", body: { monto: 2500 } });
  await expect(page.getByRole("status").filter({ hasText: "no se pudo confirmar" })).toContainText("hay 1, el pedido lleva 3");
  await seccion.getByRole("listitem").filter({ hasText: "otro-pago.png" }).getByRole("button", { name: "Rechazar" }).click();
  await dialogo.getByRole("button", { name: "Rechazar comprobante" }).click();
  await expect(dialogo.getByRole("alert")).toContainText("Indicá el motivo");
  expect(acciones).toHaveLength(1); // sin motivo no se envía
  await dialogo.getByLabel(/^Motivo/).fill("El importe no coincide");
  await dialogo.getByRole("button", { name: "Rechazar comprobante" }).click();
  await expect(seccion).toContainText("Motivo: El importe no coincide");
  expect(acciones[1]).toEqual({ ruta: "/400/comprobantes/2/rechazar", body: { motivo: "El importe no coincide" } });
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath("comprobantes-gestion.png"), fullPage: true });

  // El vendedor ve los comprobantes pero no acepta, ni registra ni anula cobros.
  roles = ["vendedor"];
  pedido.comprobantes.push(comprobante(3, "tercero.pdf"));
  await page.reload();
  await page.getByRole("button", { name: /Pedido #400/ }).click();
  await expect(seccion.getByText("tercero.pdf")).toBeVisible();
  await expect(seccion.getByRole("button", { name: "Aceptar y registrar cobro" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Registrar cobro recibido" })).toHaveCount(0);
  await expect(seccion).toContainText("Un supervisor o administrador verifica la acreditación");
});

const CATEGORIAS = [
  { id: 1, nombre: "Almacén", slug: "almacen", padre_id: null, cantidad_productos: 1 },
  { id: 2, nombre: "Galletitas", slug: "almacen-galletitas", padre_id: 1, cantidad_productos: 40 },
  { id: 3, nombre: "Galletas", slug: "almacen-galletas", padre_id: 1, cantidad_productos: 3 },
  { id: 4, nombre: "Limpieza", slug: "limpieza", padre_id: null, cantidad_productos: 0 },
  { id: 5, nombre: "Lavandinas", slug: "limpieza-lavandinas", padre_id: 4, cantidad_productos: 0 },
];
test("familias y categorías: dos columnas, búsqueda global, alta y fusión", async ({ page }) => {
  await entrarComo(page, ["supervisor"]);
  const envios = [];
  await page.route("**/api/distribuidora/catalogos/categorias**", async (route) => {
    const req = route.request();
    if (req.method() === "GET") return route.fulfill({ json: { ok: true, data: CATEGORIAS } });
    envios.push({ metodo: req.method(), url: new URL(req.url()).pathname, body: req.postDataJSON() });
    if (req.url().endsWith("/fusionar")) return route.fulfill({ json: { ok: true, data: { productos_movidos: 3 } } });
    return route.fulfill({ status: 201, json: { ok: true, data: { id: 9 } } });
  });
  await page.goto("/distribuidora/admin/categorias");
  await expect(page.getByText("2 familias · 3 categorías · 44 artículos")).toBeVisible();
  await page.getByRole("button", { name: "Cómo se ordena el catálogo" }).click(); // en celular no hay hover: se abre al tocar
  await expect(page.getByRole("tooltip")).toContainText("Familia (Almacén, Limpieza, Ferretería) › Categoría");
  await noOverflow(page);
  await page.keyboard.press("Escape");
  const familias = page.getByRole("navigation", { name: "Familias" });
  await familias.getByRole("button", { name: /Almacén/ }).click();
  await expect(page.getByRole("heading", { name: "Almacén" })).toBeVisible();
  await expect(page.getByText("1 artículo está cargado directo en la familia, sin categoría.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Eliminar Galletitas" })).toBeDisabled(); // tiene artículos
  await noOverflow(page);

  await page.getByLabel("Nueva categoría en Almacén").fill("Arroz");
  await page.getByRole("button", { name: "Agregar" }).click();
  await expect.poll(() => envios.length).toBe(1);
  expect(envios[0].body).toEqual({ nombre: "Arroz", slug: "almacen-arroz", padre_id: 1 });

  await page.getByRole("button", { name: "Fusionar Galletas" }).click();
  const dialogo = page.getByRole("dialog", { name: 'Fusionar "Galletas"' });
  await dialogo.getByRole("combobox", { name: /Destino/ }).fill("galletitas");
  await dialogo.getByRole("option", { name: /Almacén › Galletitas/ }).click();
  await expect(dialogo.getByText('3 artículos pasan a "Almacén › Galletitas".')).toBeVisible();
  await dialogo.getByRole("button", { name: "Fusionar" }).click();
  await expect.poll(() => envios.length).toBe(2);
  expect(envios[1]).toMatchObject({ metodo: "POST", url: "/api/distribuidora/catalogos/categorias/3/fusionar", body: { destino_id: 2 } });
  // Buscar con el diálogo todavía cerrándose a veces no mostraba el resultado.
  await expect(dialogo).toBeHidden();

  // La búsqueda recorre todas las familias y abre la que corresponde.
  await page.getByRole("searchbox", { name: "Buscar familia o categoría" }).fill("lavand");
  await page.getByRole("button", { name: /Limpieza › Lavandinas/ }).click();
  await expect(page.getByRole("heading", { name: "Limpieza" })).toBeVisible();
  await expect(page).toHaveURL(/familia=4/);
});

const MARCAS_GESTION = [
  { id: 1, nombre: "Arcor", articulos: 8, activos: 8, categorias: [{ id: 3, ruta: "Galletitas en gral" }] },
  { id: 2, nombre: "Bagley", articulos: 12, activos: 11, categorias: [{ id: 3, ruta: "Galletitas en gral" }] },
  { id: 4, nombre: "Terrabusi", articulos: 0, activos: 0, categorias: [] },
];
// API de marcas simulada: lista por categoría, búsqueda, gestión, alta y unificar.
async function mockMarcas(page) {
  const envios = [];
  const consultasGestion = [];
  await page.route("**/api/distribuidora/marcas**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() !== "GET") {
      envios.push({ metodo: req.method(), url: url.pathname, body: req.postDataJSON() });
      if (url.pathname.endsWith("/unificar")) return route.fulfill({ json: { ok: true, mensaje: 'Quedó "Bagley"', data: { marca: "Bagley", articulos: 8 } } });
      return route.fulfill({ status: 201, json: { ok: true, mensaje: "Marca creada", data: { id: 9, nombre: req.postDataJSON().nombre } } });
    }
    if (url.pathname.endsWith("/gestion")) {
      consultasGestion.push(Object.fromEntries(url.searchParams));
      return route.fulfill({ json: { ok: true, data: MARCAS_GESTION, total: 3, pagina: 1, total_paginas: 1, totales: { marcas: 3, articulos: 20 } } });
    }
    const q = url.searchParams.get("q")?.toLowerCase();
    const todas = [{ id: 1, nombre: "Arcor" }, { id: 2, nombre: "Bagley" }, { id: 5, nombre: "Cañuela" }];
    const data = q ? todas.filter((m) => m.nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q.normalize("NFD").replace(/[̀-ͯ]/g, "")))
      : url.searchParams.get("categoria") ? todas.slice(0, 2) : todas;
    return route.fulfill({ json: { ok: true, data } });
  });
  envios.consultasGestion = consultasGestion;
  return envios;
}
test("marcas: lista con dónde se ofrece, unificar y alta en página propia", async ({ page }) => {
  await gestionArticulos(page);
  const envios = await mockMarcas(page);
  await page.goto("/distribuidora/admin/marcas");
  await expect(page.getByText("3 marcas · 20 artículos con marca")).toBeVisible();
  await expect(page.getByRole("list", { name: "Dónde se ofrece Bagley" }).locator("visible=true")).toContainText("Galletitas en gral");
  await expect(page.getByRole("list", { name: "Dónde se ofrece Terrabusi" }).locator("visible=true")).toContainText("Sin familia ni categoría");
  await expect(page.getByRole("button", { name: "Eliminar Bagley" }).locator("visible=true")).toBeDisabled(); // tiene artículos
  await noOverflow(page);

  // Filtros y orden van al servidor y quedan en la dirección.
  await page.getByLabel(/^Estado/).selectOption("sin_articulos");
  await expect(page).toHaveURL(/estado=sin_articulos/);
  await expect.poll(() => envios.consultasGestion.at(-1)?.estado).toBe("sin_articulos");
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    await page.getByRole("button", { name: /^Artículos/ }).click(); // encabezado de la tabla
    await expect.poll(() => envios.consultasGestion.at(-1)?.orden).toBe("articulos");
  }
  await page.goto("/distribuidora/admin/marcas");

  await page.getByRole("checkbox", { name: "Elegir Arcor" }).locator("visible=true").check();
  await page.getByRole("checkbox", { name: "Elegir Bagley" }).locator("visible=true").check();
  await page.getByRole("button", { name: "Unificar" }).click();
  const dialogo = page.getByRole("dialog", { name: "Unificar 2 marcas" });
  await expect(dialogo.getByRole("radio", { name: /^Bagley/ })).toBeChecked(); // la más usada
  await dialogo.getByRole("button", { name: "Unificar" }).click();
  await expect.poll(() => envios.length).toBe(1);
  expect(envios[0]).toMatchObject({ metodo: "POST", url: "/api/distribuidora/marcas/unificar", body: { origenes: [1, 2], destino_id: 2 } });

  // Nueva marca: página propia con nombre y dónde se ofrece; al guardar vuelve a Marcas.
  await page.getByRole("button", { name: "Nueva marca" }).click();
  await expect(page).toHaveURL(/\/distribuidora\/admin\/marcas\/nueva\?volver=/);
  await page.getByLabel(/^Nombre de la marca/).fill("Molinos");
  await page.getByRole("button", { name: "Guardar marca" }).click();
  await expect(page.getByText("Elegí al menos una familia o categoría donde se ofrece.")).toBeVisible();
  await page.getByRole("button", { name: "Abrir Almacén" }).click();
  await page.getByRole("checkbox", { name: /Galletitas en gral/ }).check();
  await noOverflow(page);
  await page.getByRole("button", { name: "Guardar marca" }).click();
  await expect(page).toHaveURL(/\/distribuidora\/admin\/marcas$/);
  expect(envios[1]).toMatchObject({ metodo: "POST", url: "/api/distribuidora/marcas", body: { nombre: "Molinos", categorias: [3] } });
});
test("marca en la ficha: lista de su categoría, sin duplicar y alta en el momento", async ({ page }) => {
  const { guardados } = await gestionArticulos(page);
  const envios = await mockMarcas(page);
  await page.goto("/distribuidora/admin/productos/nuevo");

  // Sin categoría no se elige marca; con categoría, la lista trae las suyas y no duplica.
  const marca = page.getByRole("combobox", { name: /^Marca/ });
  await expect(marca).toBeDisabled();
  await page.getByRole("combobox", { name: /^Categoría/ }).fill("galle");
  await page.getByRole("option", { name: /Galletitas en gral/ }).click();
  await marca.click();
  await expect(page.getByRole("option", { name: "Bagley" })).toBeVisible();
  await marca.fill("cañuela");
  await expect(page.getByRole("option", { name: "Cañuela" })).toBeVisible(); // de otras categorías
  await expect(page.getByRole("option", { name: /Crear marca/ })).toHaveCount(0);
  await marca.fill("Molinos");
  await page.getByRole("option", { name: '+ Crear marca "Molinos"' }).click();
  await expect(marca).toHaveValue("Molinos");
  expect(envios[0]).toMatchObject({ metodo: "POST", url: "/api/distribuidora/marcas", body: { nombre: "Molinos", categorias: [3] } });
  await noOverflow(page);

  await page.getByLabel(/^Descripción del artículo/).fill("Harina 000 1 kg");
  await page.getByRole("tab", { name: /Precios/ }).click();
  // Sin precio neto, el precio final se escribe a mano (como los que vienen de la lista del cliente).
  await expect(page.getByLabel(/^Rentabilidad %/)).toBeDisabled();
  await page.getByLabel(/^Precio final/).fill("900");
  await page.getByRole("button", { name: "Guardar artículo" }).click();
  await expect(page).toHaveURL(/\/distribuidora\/admin\/productos$/);
  expect(guardados[0]).toMatchObject({ categoria_id: 3, marca_id: 9, nombre: "Harina 000 1 kg", modo_precio: "final", precio: 900, costo_neto: null });
  expect(guardados[0]).not.toHaveProperty("rentabilidad");
});

test("ofertas: carrusel en el home con precios de la zona y filtro en el catálogo", async ({ page }) => {
  await mockApi(page);
  const oferta = { ...product, id: 5, nombre: "Yerba en oferta", variedades: [{ ...product.variedades[0], id: 55, precio: 1200, precio_anterior: 1500 }] };
  await page.route("**/api/distribuidora/productos/ofertas**", (route) => route.fulfill({ json: { ok: true, data: [oferta], lista_precio: "Interior Norte" } }));
  const consultas = [];
  await page.route("**/api/distribuidora/productos?**", (route) => {
    consultas.push(Object.fromEntries(new URL(route.request().url()).searchParams));
    return route.fulfill({ json: { ok: true, data: [oferta], total: 1, pagina: 1, total_paginas: 1 } });
  });
  await page.goto("/");
  const seccion = page.getByRole("region", { name: "Ofertas para aprovechar" });
  await expect(seccion.getByText("Yerba en oferta")).toBeVisible();
  await expect(seccion.getByText("Precios para tu zona: Interior Norte")).toBeVisible();
  await expect(seccion.getByText("-20%")).toBeVisible();
  await noOverflow(page);

  await seccion.getByRole("link", { name: /Ver todas las ofertas/ }).click();
  await expect(page).toHaveURL(/\/distribuidora\/catalogo\?oferta=1$/);
  await expect(page.getByRole("button", { name: "Ofertas" })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => consultas.at(-1)?.oferta).toBe("1");
  await page.getByRole("button", { name: "Ofertas" }).click(); // vuelve al catálogo completo
  await expect.poll(() => consultas.at(-1)?.oferta).toBeUndefined();
});

test("home comercial: categorías, búsqueda y acceso a promociones", async ({ page }, info) => {
  await mockApi(page);
  const familias = ["Almacén", "Bebidas", "Limpieza", "Golosinas", "Mascotas", "Congelados"].map((nombre, i) => ({ id: i + 1, nombre, padre_id: null }));
  await page.route("**/api/distribuidora/catalogos/categorias", (route) => route.fulfill({ json: { ok: true, data: [...familias, { id: 90, nombre: "Arroces", padre_id: 1 }] } }));
  const seleccion = Array.from({ length: 8 }, (_, i) => ({ ...product, id: i + 1, nombre: ["Arroz largo fino", "Yerba mate", "Aceite de girasol", "Galletitas surtidas", "Harina 000", "Fideos secos", "Azúcar", "Sal fina"][i] }));
  await page.route("**/api/distribuidora/productos?**", (route) => route.fulfill({ json: { ok: true, data: seleccion, total: 8, total_paginas: 1 } }));
  await page.route("**/api/distribuidora/productos/ofertas**", (route) => route.fulfill({ json: { ok: true, data: seleccion.slice(0, 3).map((p) => ({ ...p, variedades: [{ ...p.variedades[0], precio_anterior: 1500 }] })) } }));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Todo para abastecer\s*tu negocio\./);
  const familiasRegion = page.getByRole("region", { name: "Comprá por categoría" });
  await expect(familiasRegion.getByRole("link", { name: "Almacén", exact: true })).toBeVisible();
  await expect(familiasRegion.getByRole("link", { name: "Arroces", exact: true })).toHaveCount(0);
  await expect(page.getByRole("complementary", { name: "Promociones destacadas" })).toBeVisible();
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath("home-comercial.png"), fullPage: true });
  await familiasRegion.getByRole("link", { name: "Almacén", exact: true }).click();
  await expect(page).toHaveURL(/catalogo\?categoria=1$/);
  await page.goto("/");
  await page.getByRole("search", { name: "Buscar en el catálogo" }).getByRole("searchbox").fill("yerba & té");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect.poll(() => new URL(page.url()).searchParams.get("q")).toBe("yerba & té");
  await page.goto("/");
  await page.getByRole("complementary", { name: "Promociones destacadas" }).getByRole("link", { name: "Explorar ofertas", exact: true }).click();
  await expect(page).toHaveURL(/catalogo\?oferta=1$/);
});

test("home comercial: sin ofertas ni productos mantiene navegación y contacto", async ({ page }) => {
  await mockApi(page);
  await page.route("**/api/distribuidora/productos/ofertas**", (route) => route.fulfill({ json: { ok: true, data: [] } }));
  await page.route("**/api/distribuidora/productos?**", (route) => route.fulfill({ json: { ok: true, data: [], total: 0 } }));
  await page.goto("/");
  await expect(page.getByText("Estamos preparando el catálogo.", { exact: false })).toBeVisible();
  await expect(page.getByRole("region", { name: "Ofertas para aprovechar" })).toHaveCount(0);
  await expect(page.getByRole("complementary", { name: "Promociones destacadas" })).toHaveCount(0);
  await expect(page.getByRole("complementary", { name: "Explorá el catálogo" }).getByRole("link", { name: "Explorar productos" })).toHaveAttribute("href", "/distribuidora/catalogo");
  // El contacto vive en el pie (bloque #contacto); los datos sin completar no se muestran.
  await expect(page.locator("#contacto").getByText("Mirá los productos y armá tu pedido")).toBeVisible();
  await expect(page.locator("#contacto").getByText("[Tu número acá]")).toHaveCount(0);
  await noOverflow(page);
});

test("home góndola: diferenciales, ocho familias más 'Ver todo' y todo visible sin animaciones", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockApi(page);
  const familias = ["Almacén", "Bebidas", "Limpieza", "Golosinas", "Mascotas", "Lácteos", "Perfumería", "Bazar", "Congelados"].map((nombre, i) => ({ id: i + 1, nombre, padre_id: null }));
  await page.route("**/api/distribuidora/catalogos/categorias**", (route) => route.fulfill({ json: { ok: true, data: familias } }));
  await page.goto("/");
  const valor = page.getByRole("list", { name: /^Por qué / });
  await expect(valor.getByText("Pedidos sin sorpresas")).toBeVisible();
  await expect(valor.getByText("Confirmamos tu nota de pedido antes de prepararla.")).toBeVisible();
  const gondola = page.getByRole("region", { name: "Comprá por categoría" });
  await expect(gondola.getByRole("heading", { name: "Recorré la góndola." })).toBeVisible();
  await expect(gondola.getByRole("link", { name: "Bazar", exact: true })).toHaveCount(1);
  await expect(gondola.getByRole("link", { name: "Congelados", exact: true })).toHaveCount(0);
  await expect(gondola.getByRole("link", { name: "Ver todo", exact: true })).toHaveAttribute("href", "/distribuidora/catalogo");
  // Con el movimiento reducido nada queda a mitad de una animación y la frase se lee entera.
  await expect(gondola.getByRole("link", { name: "Almacén", exact: true })).toHaveCSS("opacity", "1");
  await expect(page.getByText("Elegís la presentación.", { exact: false })).toHaveCSS("color", /^rgb\(/);
  // El WhatsApp sin completar en home_config.js no se ofrece en el cierre.
  await expect(page.getByRole("region", { name: "Armá tu pedido hoy." }).getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
  await noOverflow(page);
});

test("home comercial: permite reintentar si falla el catálogo", async ({ page }) => {
  await mockApi(page);
  let fallar = true;
  await page.route("**/api/distribuidora/productos?**", (route) => route.fulfill(fallar
    ? { status: 503, json: { ok: false, mensaje: "No disponible" } }
    : { json: { ok: true, data: [product], total: 1 } }));
  await page.route("**/api/distribuidora/productos/ofertas**", (route) => route.fulfill({ status: 503, json: { ok: false } }));
  await page.goto("/");
  // CAT-61: cada familia es una fila propia y se reintenta sola.
  const seccion = page.getByRole("region", { name: "Almacén" });
  await expect(seccion.getByText("No pudimos cargar Almacén.")).toBeVisible({ timeout: 15000 });
  fallar = false;
  await seccion.getByRole("button", { name: "Reintentar", exact: true }).click();
  await expect(seccion.getByRole("link", { name: "Arroz largo fino", exact: true })).toBeVisible();
  await expect(seccion.getByRole("link", { name: "Ver todo Almacén" })).toHaveAttribute("href", "/distribuidora/catalogo?categoria=1");
  await expect(page.getByRole("complementary", { name: "Promociones destacadas" })).toHaveCount(0);
  await noOverflow(page);
});

test("PAN-04: sin permiso para una pantalla, quien tiene panel va al inicio con un aviso; el cliente, a la portada", async ({ page }) => {
  await entrarComo(page, ["vendedor"], { pedidos: PEDIDOS_SIN_MONTOS, stock: null });
  await page.goto("/distribuidora/admin/productos");
  await expect(page).toHaveURL(/\/panel$/);
  await expect(page.getByRole("status").filter({ hasText: "No tenés permiso para ver esa pantalla" })).toBeVisible();
  // El aviso es por cada intento: al volver a entrar al inicio ya no está.
  await page.reload();
  await expect(page.getByText("No tenés permiso para ver esa pantalla")).toHaveCount(0);

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await entrarComo(page, ["cliente"]);
  await page.goto("/distribuidora/admin/productos");
  await expect(page).not.toHaveURL(/\/panel|\/admin/);
  await expect(page.getByText("No tenés permiso para ver esa pantalla")).toHaveCount(0);
});

test("CAT-04 a CAT-08: la categoría se despliega con sus artículos, de a 10, y permite agregar uno ahí mismo", async ({ page }) => {
  await entrarComo(page, ["supervisor"]);
  await page.route("**/api/distribuidora/catalogos/categorias**", (route) => route.fulfill({ json: { ok: true, data: CATEGORIAS } }));
  const pedidos = [];
  let falloGalletas = true;
  await page.route("**/api/distribuidora/productos?**", (route) => {
    const url = new URL(route.request().url());
    const categoria = Number(url.searchParams.get("categoria"));
    const pagina = Number(url.searchParams.get("pagina") || 1);
    pedidos.push({ categoria, pagina, por_pagina: Number(url.searchParams.get("por_pagina")) });
    // Falla (también el reintento automático) hasta que se toca "Reintentar".
    if (categoria === 3 && falloGalletas) return route.fulfill({ status: 503, json: { ok: false, mensaje: "Servidor despertando" } });
    if (categoria !== 2) return route.fulfill({ json: { ok: true, data: [], total: 0, pagina: 1, total_paginas: 0 } });
    const desde = (pagina - 1) * 10;
    const data = Array.from({ length: 10 }, (_, i) => ({
      id: 100 + desde + i, nombre: `Galletita ${desde + i + 1}`, activo: desde + i !== 1,
      variedades: [{ id: 500 + desde + i, cod_ref: `GA-${desde + i + 1}`, precio: 1200, controla_stock: true, cantidad: 24, unidad_medida: "PAQUETE", unidades_por_bulto: 12, unidad_bulto: "CAJA" }],
    }));
    return route.fulfill({ json: { ok: true, data, total: 40, pagina, total_paginas: 4 } });
  });
  await page.goto("/distribuidora/admin/categorias?familia=1");
  // Antes de abrir una categoría no se piden artículos.
  expect(pedidos).toHaveLength(0);
  await page.getByRole("button", { name: /^Galletitas \d/ }).click();
  const lista = page.getByRole("region", { name: "Artículos de Galletitas" });
  await expect(lista.getByRole("link", { name: /Galletita 1\b/ })).toBeVisible();
  await expect(lista.getByRole("listitem")).toHaveCount(10);
  await expect(lista.getByRole("listitem").filter({ hasText: "Galletita 2" })).toContainText("Inactivo");
  await expect(lista.getByRole("listitem").first()).toContainText("GA-1");
  await expect(lista.getByRole("listitem").first()).toContainText("2 cajas");
  expect(pedidos[0]).toEqual({ categoria: 2, pagina: 1, por_pagina: 10 });
  await expect(page).toHaveURL(/familia=1&categoria=2/);
  await noOverflow(page);

  await lista.getByRole("button", { name: "Ver más" }).click();
  await expect(lista.getByRole("listitem")).toHaveCount(20);

  // Volver desde la ficha deja la categoría abierta.
  await expect(lista.getByRole("link", { name: "Artículo en Galletitas" })).toHaveAttribute("href", /\/distribuidora\/admin\/productos\/nuevo\?volver=.*categoria%3D2.*&familia=2$/);
  await page.reload();
  await expect(page.getByRole("region", { name: "Artículos de Galletitas" })).toBeVisible();

  // Una sola abierta: abrir otra cierra la anterior. Vacía ofrece agregar; un error ofrece reintentar.
  await page.getByRole("button", { name: /^Galletas \d/ }).click();
  await expect(page.getByRole("region", { name: "Artículos de Galletitas" })).toHaveCount(0);
  const galletas = page.getByRole("region", { name: "Artículos de Galletas" });
  await expect(galletas.getByRole("alert")).toContainText("No se pudieron cargar los artículos");
  falloGalletas = false;
  await galletas.getByRole("button", { name: "Reintentar" }).click();
  await expect(galletas).toContainText("Todavía no hay artículos en Galletas");
  await expect(galletas.getByRole("link", { name: "Artículo en Galletas" })).toBeVisible();
  await page.getByRole("button", { name: /^Galletas \d/ }).click();
  await expect(galletas).toHaveCount(0);
  await expect(page).not.toHaveURL(/categoria=/);
});

test("CAT-13, CAT-14 y CAT-16: la ficha solo ofrece categorías, agrupadas por familia", async ({ page }) => {
  await entrarComo(page, ["supervisor"]);
  await page.route("**/api/distribuidora/catalogos/categorias**", (route) => route.fulfill({ json: { ok: true, data: CATEGORIAS } }));
  // Artículo viejo cargado directo en la familia Almacén.
  await page.route("**/api/distribuidora/productos/77", (route) => route.fulfill({ json: { ok: true, data: {
    id: 77, nombre: "Yerba Suelta", activo: true, categoria_id: 1, categoria: { id: 1, nombre: "Almacén" },
    variedades: [{ id: 770, precio: 900, iva_porcentaje: 21, unidad_medida: "UNIDAD", unidades_por_bulto: 1, unidad_bulto: "CAJA" }],
  } } }));

  // Una familia que llega por la dirección no se precarga: no es una categoría.
  await page.goto("/distribuidora/admin/productos/nuevo?familia=1");
  const campo = page.getByRole("combobox", { name: /^Categoría/ });
  await expect(campo).toHaveValue("");
  await campo.click();
  const lista = page.getByRole("listbox", { name: "Categoría" });
  await expect(lista.getByText("Almacén", { exact: true })).toBeVisible();
  await expect(lista.getByText("Limpieza", { exact: true })).toBeVisible();
  await expect(lista.getByRole("option")).toHaveText([/^Galletas/, /^Galletitass*40 artículos$/, /^Lavandinass*0 artículos$/]);
  await expect(lista.getByRole("option", { name: /^Almacén/ })).toHaveCount(0);
  // Buscar por la familia trae sus categorías; elegida, se lee la ruta completa.
  await campo.fill("limpieza");
  await expect(lista.getByRole("option")).toHaveText([/^Lavandinas/]);
  await lista.getByRole("option", { name: /Lavandinas/ }).click();
  await expect(campo).toHaveValue("Limpieza › Lavandinas");
  await noOverflow(page);

  await page.goto("/distribuidora/admin/productos/77");
  await expect(page.getByRole("status").filter({ hasText: "Estaba en la familia Almacén sin categoría: elegí una para guardarlo." })).toBeVisible();
  await expect(page.getByRole("combobox", { name: /^Categoría/ })).toHaveValue("");
});
test("CLI-11 a CLI-13: el admin ve los clientes, busca, filtra por localidad y llega a sus pedidos", async ({ page }) => {
  await entrarComo(page, ["admin"]);
  const carla = { usuario_id: 21, nombre: "Carla", apellido: "Completa", email: "carla@example.test", celular: "3487 45-6789", razon_social: "Almacén Carla", condicion_iva: "consumidor_final", cuit: "30111222", direccion: "Mitre 50", provincia: "Buenos Aires", localidad: "Zárate", codigo_postal: null, cantidad_pedidos: 3 };
  const nuevo = { ...carla, usuario_id: 22, nombre: "Beto", apellido: "Nuevo", razon_social: null, email: null, localidad: "Campana", condicion_iva: "responsable_inscripto", cuit: "20-12345678-6", cantidad_pedidos: 0 };
  const pedidos = [];
  await page.route("**/api/distribuidora/clientes**", (route) => {
    const params = new URL(route.request().url()).searchParams;
    pedidos.push(Object.fromEntries(params));
    const q = (params.get("q") || "").toLowerCase();
    const data = [carla, nuevo].filter((c) => (!q || `${c.nombre} ${c.apellido}`.toLowerCase().includes(q)) && (!params.get("localidad") || c.localidad === params.get("localidad")));
    return route.fulfill({ json: { ok: true, data, localidades: ["Campana", "Zárate"], total: data.length, totalPages: data.length ? 1 : 0, page: 1, limit: 50 } });
  });
  const filtrosPedidos = [];
  await page.route("**/api/distribuidora/notas-pedido/todas**", (route) => {
    filtrosPedidos.push(new URL(route.request().url()).searchParams.get("cliente"));
    return route.fulfill({ json: { ok: true, total: 0, totalPages: 0, page: 1, data: [] } });
  });
  await page.goto("/distribuidora/admin/clientes");
  await expect(page.getByRole("heading", { name: "Clientes", exact: true })).toBeVisible();
  const lista = page.getByRole("list", { name: "Listado de clientes" });
  await expect(lista.getByRole("listitem")).toHaveCount(2);
  await expect(lista.getByText("Almacén Carla")).toBeVisible();
  await expect(lista.getByText("Consumidor Final · 30111222")).toBeVisible();
  await expect(lista.getByText("Mitre 50, Zárate, Buenos Aires")).toBeVisible();
  await expect(lista.getByText("Todavía sin pedidos")).toBeVisible();
  await noOverflow(page);

  await page.getByRole("searchbox", { name: "Buscar clientes" }).fill("carla");
  await expect(lista.getByRole("listitem")).toHaveCount(1);
  expect(pedidos.at(-1).q).toBe("carla");
  await page.getByLabel("Localidad").selectOption("Campana");
  await expect(page.getByText("No hay clientes con estos filtros.")).toBeVisible();
  await page.getByLabel("Localidad").selectOption("Zárate");
  await page.getByRole("link", { name: "Ver sus 3 pedidos" }).click();

  await expect(page).toHaveURL(/\/distribuidora\/admin\/notas-pedido\?cliente=21/);
  await expect(page.getByText("Pedidos de Carla Completa")).toBeVisible();
  await expect.poll(() => filtrosPedidos.at(-1)).toBe("21");
  await page.getByRole("button", { name: "Ver todos los pedidos" }).click();
  await expect(page.getByText("Pedidos de Carla Completa")).toHaveCount(0);
  await expect.poll(() => filtrosPedidos.at(-1)).toBeFalsy();
});
test("CLI-14: sin el permiso tildado, el supervisor no tiene Clientes en el menú", async ({ page }) => {
  await entrarComo(page, ["supervisor"], { ...RESUMEN_PANEL, pedidos: PEDIDOS_SIN_MONTOS });
  await page.goto("/panel");
  const menu = await menuPanel(page);
  await expect(menu.getByRole("link", { name: "Notas de pedido" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Clientes" })).toHaveCount(0);
});
test("CLI-11: sin clientes con datos completos, lo explica", async ({ page }) => {
  await entrarComo(page, ["admin"]);
  await page.route("**/api/distribuidora/clientes**", (route) => route.fulfill({ json: { ok: true, data: [], localidades: [], total: 0, totalPages: 0, page: 1, limit: 50 } }));
  await page.goto("/distribuidora/admin/clientes");
  await expect(page.getByText("Todavía no hay clientes con los datos completos.")).toBeVisible();
});
// PRE-30 a PRE-39: la API de "Actualizar precios" simulada como un servidor con estado.
async function mockPreciosCliente(page, { errorAlValidar } = {}) {
  const ID = "11111111-2222-4333-8444-555555555555";
  const filas = {
    repetido: [{ cod: "006021", estado: "repetido", articulo: "Vino Cuatro Monos Locos", descripcion: "MARCOLAR Cacer.22", precioAntes: 20504.7,
      opciones: [{ precio: 20504.7, descripcion: "MARCOLAR Cacer.22 Prestig.", fila: 1297, origen: "LISTA" }, { precio: 13951.61, descripcion: "VINO CUATRO MONOS LOCOS 4*750cc", fila: 1343, origen: "LISTA" }] }],
    revisar: [{ cod: "000103", estado: "revisar", articulo: "Gomitas Yelly Buttons Mogul", descripcion: "Gomitas Mogul Yelly Buttons", precioAntes: 1856.29, precioNuevo: 2324.33, variacion: 25.2, motivos: ["variacion"], origen: "Datos Exportados" }],
    sube: [{ cod: "000144", estado: "sube", articulo: "Caramelos Butter Toffees", descripcion: "Car.Arcor Butt.Toff.", precioAntes: 12000, precioNuevo: 12972.89, variacion: 8.1 }],
  };
  const decisiones = {};
  const pedidos = { lotes: [] };
  let trabajo = null;
  const conPendientes = () => ({ ...trabajo, pendientes: 2 - Object.keys(decisiones).length, decididas: Object.keys(decisiones).length });
  await page.route("**/api/distribuidora/precios-cliente/**", async (route) => {
    const req = route.request(), url = new URL(req.url()), ruta = url.pathname.replace(/^.*precios-cliente/, "");
    const responder = (data, status = 200) => route.fulfill({ status, json: status === 200 ? { ok: true, data } : { ok: false, mensaje: data } });
    if (ruta === "/historial") return responder(trabajo ? [{ id: ID, archivo: trabajo.archivo, estado: trabajo.estado, resultado: trabajo.resultado, creado_en: trabajo.creado_en }] : []);
    if (ruta === "/validar") {
      if (errorAlValidar) return responder(errorAlValidar, 400);
      trabajo = { id: ID, archivo: "LISTA DE PRECIOS DC-FSA.xlsx", estado: "validado", creado_en: "2026-11-19T12:00:00Z", fecha_lista: "2026-11-19", siguiente_lote: 0, total_lotes: 1,
        resumen: { total: 6, repetido: 1, revisar: 1, sube: 1, sin_precio: 2, sin_cambio: 1, listas_regionales: 1 }, resultado: {}, puedeDeshacer: false, ajustarListas: null };
      return responder(conPendientes());
    }
    if (ruta === `/${ID}`) return responder(conPendientes());
    if (ruta === `/${ID}/filas`) {
      const lista = (filas[url.searchParams.get("estado")] ?? []).map((f) => ({ ...f, decision: decisiones[f.cod] ?? null }));
      return responder({ filas: lista, total: lista.length, pagina: 1, paginas: 1 });
    }
    if (ruta === `/${ID}/decisiones`) {
      const cuerpo = req.postDataJSON();
      if (cuerpo.aprobarTodos) decisiones["000103"] = "aprobar";
      for (const [cod, valor] of Object.entries(cuerpo.decisiones ?? {})) { if (valor === null) delete decisiones[cod]; else decisiones[cod] = valor; }
      return responder(conPendientes());
    }
    if (ruta === `/${ID}/lote`) {
      pedidos.lotes.push(req.postDataJSON());
      trabajo = { ...trabajo, estado: "completado", siguiente_lote: 1, ajustarListas: req.postDataJSON().ajustarListas, puedeDeshacer: true, resultado: { precios: 3, listas_regionales: 1 } };
      return responder(conPendientes());
    }
    if (ruta === `/${ID}/deshacer`) {
      trabajo = { ...trabajo, estado: "deshecho", puedeDeshacer: false, resultado: { ...trabajo.resultado, deshacer: { revertidos: 3, no_revertidos: 0, codigos_no_revertidos: [] } } };
      return responder(conPendientes());
    }
    return responder("Ruta no simulada", 404);
  });
  return pedidos;
}
test("PRE-30 a PRE-39: actualizar precios con la lista del cliente, elegir repetidos, aprobar todos, aplicar y deshacer", async ({ page }) => {
  await entrarComo(page, ["admin"]);
  const pedidos = await mockPreciosCliente(page);
  await page.goto("/panel");
  await (await menuPanel(page)).getByRole("link", { name: "Actualizar precios" }).click();
  await expect(page.getByRole("heading", { name: "Actualizar precios" })).toBeVisible();
  await expect(page.getByText("Todavía no subiste ninguna lista.")).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({ name: "LISTA DE PRECIOS DC-FSA.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from("excel") });
  await page.getByRole("button", { name: "Leer la lista" }).click();
  await expect(page).toHaveURL(/precios-cliente\?id=/);
  await expect(page.getByText("artículos de la tienda están en 0 en la lista")).toBeVisible();
  await expect(page.getByText("Faltan 2 decisiones")).toBeVisible();
  await noOverflow(page);

  // Arranca en el primer grupo que pide decisión: el código repetido.
  await expect(page.getByRole("heading", { name: "Código repetido" })).toBeVisible();
  await page.getByRole("radio", { name: /VINO CUATRO MONOS/ }).check();
  await expect(page.getByText("Falta 1 decisión")).toBeVisible();

  await page.getByRole("button", { name: /A revisar/ }).click();
  await expect(page.getByText("Precio de Datos Exportados")).toBeVisible();
  await page.getByRole("button", { name: "Aprobar todos" }).click();
  await expect(page.getByRole("button", { name: "Aprobar", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/Faltan? \d+ decisi/)).toHaveCount(0);

  await expect(page.getByText("hasta 1 precio especial")).toBeVisible();
  await page.getByRole("button", { name: "Aplicar actualización" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Aplicar" }).click();
  await expect(page.getByRole("heading", { name: "Actualización aplicada" })).toBeVisible();
  await expect(page.getByText("Precios actualizados")).toBeVisible();
  expect(pedidos.lotes).toEqual([{ index: 0, confirm: true, ajustarListas: true }]);

  await page.getByRole("button", { name: "Deshacer" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Deshacer" }).click();
  await expect(page.getByRole("heading", { name: "Actualización deshecha" })).toBeVisible();
  await expect(page.getByText("Se volvieron atrás 3 artículos.")).toBeVisible();
  await noOverflow(page);
});
test("PRE-30: si el Excel no es la lista, lo dice y deja reintentar sin cambiar nada", async ({ page }) => {
  await entrarComo(page, ["admin"]);
  await mockPreciosCliente(page, { errorAlValidar: "El archivo no tiene la hoja LISTA. Hojas encontradas: Hoja1." });
  await page.goto("/distribuidora/admin/precios-cliente");
  await page.locator('input[type="file"]').setInputFiles({ name: "otra.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from("x") });
  await page.getByRole("button", { name: "Leer la lista" }).click();
  await expect(page.getByText("El archivo no tiene la hoja LISTA. Hojas encontradas: Hoja1.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await expect(page).not.toHaveURL(/\?id=/);
});
// CAT-52 a CAT-58: mantenimiento del catálogo, simulado como un servidor con estado.
async function mockMantenimiento(page) {
  let estado = { articulos: 2019, presentaciones: 2021, categorias: 120, marcas: 300, carritos: 4, preciosRegionales: 10, renglonesPedidos: 55,
    catalogo: { articulos: 600, conFoto: 400 }, carga: null, puedeCargar: false };
  const pedidos = { limpiar: [], lotes: [] };
  await page.route("**/api/distribuidora/mantenimiento/catalogo**", async (route) => {
    const req = route.request(), ruta = new URL(req.url()).pathname.replace(/^.*\/catalogo/, "");
    if (ruta === "" ) return route.fulfill({ json: { ok: true, data: estado } });
    if (ruta === "/limpiar") {
      pedidos.limpiar.push(req.postDataJSON());
      estado = { ...estado, articulos: 0, presentaciones: 0, categorias: 0, marcas: 0, carritos: 0, preciosRegionales: 0, renglonesPedidos: 0, puedeCargar: true };
      return route.fulfill({ json: { ok: true, data: { articulos: 2019, categorias: 120, marcas: 300 } } });
    }
    if (ruta === "/cargar") {
      const { lote } = req.postDataJSON();
      pedidos.lotes.push(lote);
      const fin = lote === 2;
      if (fin) estado = { ...estado, articulos: 580, puedeCargar: false };
      return route.fulfill({ json: { ok: true, data: { estado: fin ? "completado" : "procesando", siguiente_lote: lote + 1, total_lotes: 3, resultado: { articulos: 580, categorias: 90, fotos: 400, errores: 0 } } } });
    }
    return route.fulfill({ status: 404, json: { ok: false, mensaje: "Ruta no simulada" } });
  });
  return pedidos;
}
test("CAT-52 a CAT-58: el super admin limpia con la frase y carga el catálogo del cliente por lotes", async ({ page }) => {
  // La web lee el interruptor al compilarse: apagado (producción ya cargada), lo prueba el test de CAT-60.
  test.skip(!clientConfig.tienda.mantenimientoCatalogo, "mantenimientoCatalogo está apagado en proyecto/client_config.js");
  await entrarComo(page, ["super_admin"]);
  const pedidos = await mockMantenimiento(page);
  await page.goto("/panel");
  await (await menuPanel(page)).getByRole("link", { name: "Mantenimiento del catálogo" }).click();
  await expect(page.getByRole("heading", { name: "Mantenimiento del catálogo" })).toBeVisible();
  await expect(page.getByText("Ya hay artículos cargados: para cargar de nuevo, primero limpiá.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cargar catálogo del cliente" })).toBeDisabled();
  await noOverflow(page);

  await page.getByRole("button", { name: "Limpiar artículos…" }).click();
  const borrar = page.getByRole("button", { name: "Borrar todo" });
  await expect(borrar).toBeDisabled();
  await page.getByRole("textbox").fill("borrar artículos");
  await expect(borrar).toBeDisabled();
  await page.getByRole("textbox").fill("BORRAR ARTÍCULOS");
  await borrar.click();
  await expect(page.getByRole("button", { name: "Borrar todo" })).toHaveCount(0);
  expect(pedidos.limpiar).toEqual([{ confirmacion: "BORRAR ARTÍCULOS" }]);

  await page.getByRole("button", { name: "Cargar catálogo del cliente" }).click();
  await expect(page.getByText(/Listo: 580 artículos, 90 categorías y 400 fotos/)).toBeVisible();
  expect(pedidos.lotes).toEqual([0, 1, 2]);
  await page.getByRole("link", { name: "Siguiente: Actualizar precios" }).click();
  await expect(page).toHaveURL(/precios-cliente/);
});
test("CAT-60: con el mantenimiento apagado, ni el super admin ve la página ni su menú", async ({ page }) => {
  test.skip(clientConfig.tienda.mantenimientoCatalogo, "mantenimientoCatalogo está encendido en proyecto/client_config.js");
  await entrarComo(page, ["super_admin"]);
  await page.goto("/panel");
  const menu = await menuPanel(page);
  await expect(menu.getByRole("link", { name: "Actualizar precios" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Mantenimiento del catálogo" })).toHaveCount(0);
  await page.goto("/distribuidora/admin/mantenimiento");
  await expect(page.getByRole("heading", { name: "Mantenimiento del catálogo" })).toHaveCount(0);
});
test("CAT-52: un admin no ve el mantenimiento del catálogo", async ({ page }) => {
  await entrarComo(page, ["admin"]);
  await page.goto("/panel");
  const menu = await menuPanel(page);
  await expect(menu.getByRole("link", { name: "Actualizar precios" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Mantenimiento del catálogo" })).toHaveCount(0);
});

test("AYU-01 a AYU-06: el vendedor ve solo su ayuda, busca, abre un tema y no entra a la de otra función", async ({ page }) => {
  await entrarComo(page, ["vendedor"], { ...RESUMEN_PANEL, pedidos: PEDIDOS_SIN_MONTOS, stock: null });
  await page.goto("/panel");
  await (await menuPanel(page)).getByRole("link", { name: "Ayuda" }).click();
  await expect(page).toHaveURL(/\/panel\/ayuda$/);
  await expect(page.getByRole("heading", { name: "Ayuda", level: 1 })).toBeVisible();
  // Quien entra por primera vez tiene un acceso directo a la guía de inicio.
  await expect(page.getByRole("link", { name: /¿Es tu primera vez?/ })).toHaveAttribute("href", "/panel/ayuda/bienvenida");
  await expect(page.getByRole("link", { name: /Notas de pedido: atender un pedido/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Ajuste masivo de precios/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Roles y permisos/ })).toHaveCount(0);
  await noOverflow(page);

  const buscar = page.getByRole("searchbox", { name: "Buscar en la ayuda" });
  await buscar.fill("ajuste masivo");
  await expect(page.getByText('No encontramos ayuda sobre "ajuste masivo"')).toBeVisible();
  await buscar.fill("CARGA");
  const contenido = page.locator("#panel-contenido");
  await expect(contenido.getByRole("link", { name: /Lista de carga/ })).toBeVisible();
  await contenido.getByRole("link", { name: /Lista de carga/ }).click();
  await expect(page).toHaveURL(/\/panel\/ayuda\/lista-carga$/);
  await expect(page.getByRole("heading", { name: "Lista de carga", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir a la pantalla" })).toHaveAttribute("href", "/distribuidora/admin/lista-carga");
  await page.getByRole("navigation", { name: "Temas relacionados" }).getByRole("link", { name: "Notas de pedido: atender un pedido" }).click();
  await expect(page.getByRole("heading", { name: "Notas de pedido: atender un pedido", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Temas relacionados" }).getByRole("link", { name: "Cobros y comprobantes" })).toHaveCount(0);
  await noOverflow(page);

  await page.goto("/panel/ayuda/ajuste-masivo");
  await expect(page.getByText("Esta ayuda es para otra función del panel.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ajuste masivo de precios" })).toHaveCount(0);
});

test("AYU-05: el ? de Artículos abre su ayuda; un cliente no tiene ayuda", async ({ page }) => {
  await entrarComo(page, ["supervisor"]);
  await page.goto("/distribuidora/admin/productos");
  await page.getByRole("link", { name: "Ayuda: Artículos: buscar, cargar y editar" }).click();
  await expect(page).toHaveURL(/\/panel\/ayuda\/articulos$/);
  await expect(page.getByRole("heading", { name: "Artículos: buscar, cargar y editar", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Temas relacionados" }).getByRole("link", { name: "Precio desde el costo y rentabilidad" })).toBeVisible();

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await entrarComo(page, ["cliente"]);
  await page.goto("/panel/ayuda");
  await expect(page).not.toHaveURL(/\/panel/);
});

test("navbar con sesión: iniciales y nombre de pila; al abrir, nombre completo y el rol solo para el personal", async ({ page }, info) => {
  const escritorio = info.project.name === "desktop";
  const abrirCuenta = async (nombre) => {
    await page.getByRole("button", { name: `Mi cuenta: ${nombre}` }).click();
    return escritorio ? page.locator("#account-menu") : page.getByRole("dialog");
  };
  await mockApi(page);
  await page.addInitScript(() => localStorage.setItem("token", "mock-session"));
  await page.goto("/");
  const boton = page.getByRole("button", { name: "Mi cuenta: Ana Cliente" });
  await expect(boton).toBeVisible();
  await expect(boton).toContainText("AC");
  if (escritorio) await expect(boton).toContainText("Ana");
  const cuenta = await abrirCuenta("Ana Cliente");
  await expect(cuenta.getByText("Ana Cliente", { exact: true })).toBeVisible();
  await expect(cuenta.getByText("Cliente", { exact: true })).toHaveCount(0);
  await noOverflow(page);

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await entrarComo(page, ["supervisor"]);
  await page.goto("/");
  const delEquipo = await abrirCuenta("Eva");
  await expect(delEquipo.getByText("Encargado", { exact: true })).toBeVisible();
});
