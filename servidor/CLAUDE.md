# Servidor de DistribuCG

Complementa `../CLAUDE.md` (se lee junto con la raíz).

## Scripts de datos y producción (los corre el usuario)

| Acción | Comando |
| --- | --- |
| Precios de demostración (escribe en la base de `.env.local`; nunca en el esquema de producción) | `npm --prefix servidor run seed:precios-demo` (lo corre el usuario). Con `CATALOGO_DEMO_AL_INICIAR=true` lo hace el arranque (`seed/catalogo_demo.js`) |
| Subir fotos del catálogo del cliente a Cloudinary (escribe `seed/imagenes_catalogo.json`) | `npm --prefix servidor run imagenes:subir -- "<carpeta con _indice.json>"` (lo corre el usuario; usa sus claves). Con `IMAGENES_CATALOGO_AL_INICIAR=true` el arranque asigna esas fotos por `cod_ref` a los artículos sin foto (`seed/imagenes_catalogo.js`) |
| Dar de baja el catálogo inicial de demostración (sin `--confirmar` solo cuenta) | `npm --prefix servidor run catalogo:retirar-demo -- --confirmar` (lo corre el usuario; escribe en la base de producción, lee `.env.produccion`) |
| Respaldo del catálogo: planilla y todas las fotos a una carpeta (solo lee la base de producción; restaurar fotos con `imagenes:subir -- "<carpeta>/fotos" --todas`) | `npm --prefix servidor run catalogo:respaldo -- "<carpeta>"` (lo corre el usuario; lee `.env.produccion`). La planilla sola: Artículos › "Descargar respaldo" |
| Revisar los `.env` (solo nombres, sin valores) | `npm --prefix servidor run env:verificar` (lo corre el usuario; lee sus `.env.local` y `.env.produccion`) |

## Base de datos y pruebas

  Si hace falta pero está fuera del alcance, explicar el cambio concreto y continuar lo independiente.
- No agregar sincronizaciones automáticas ni importar las bases/esquemas del gimnasio.
  La conexión actual está en `database/sequelize.js`; la URL sale de `BD_URL` (Supabase).
  Esquemas: `dcdist` en producción (`deploymentConfig.esquemaProduccion`; antes `gc_dist`) y `gc_dist_test` (predeterminado) para pruebas en el PostgreSQL local; solo minúsculas.
- `servidor/tests/ux_rules.test.mjs` prueba reglas sin conexión a la base.
- `checkout.integration.mjs` fuerza localhost, vacía `BD_URL`, crea un schema
  `codex_ux_test_<uuid>` y elimina solo ese schema al terminar. Necesita PostgreSQL local.
  Sus sincronizaciones están limitadas a ese schema temporal; conservar esos límites.
- Playwright levanta solo Vite en `127.0.0.1:4178` y simula la API; no necesita iniciar el backend.
  Usa Chromium en desktop, mobile y small-mobile. No prueba por sí solo la persistencia real.
- No enviar correos, procesar pagos externos ni subir archivos reales al ejecutar pruebas.

## Variables de entorno

Variables: en la PC el servidor lee solo `servidor/.env.local` (PostgreSQL local, `BD_URL` vacía) y Vite
`frontend/.env.local`. `*/.env.produccion` tiene lo de Render y Vercel (se pega con "Add from .env" /
"Import .env"); el código no lo lee, salvo los scripts de producción con `node --env-file=.env.produccion`
(`catalogo:retirar-demo`, `catalogo:respaldo`, `admin:verificar`, `imagenes:subir`). Los moldes con valores falsos son
`.env.local.example` y `.env.produccion.example`; un `.env` a secas ya no se usa.
