# Negocio de la distribuidora

Complementa `../../../../CLAUDE.md`: configuración y reglas del rubro.

- `rubros/eccomerce_distribuidora/order_config.js`: estados, transiciones, stock por estado y comprobantes de cobro.
- `core/permisos_config.js`: lista de TODOS los permisos del personal: los del core ahí y los de cada rubro en
  `proyecto/permisos_rubros.js` (`pedidos.ver`, `cobros.gestionar`, `precios.editar`…), que se suman a la misma lista,
  sus grupos, dependencias (`requiere`) y los roles que los reciben al aparecer (`porDefecto`). Qué rol tiene
  cada permiso vive en la base (`rol_permiso`) y se edita en `/admin/permisos`. `admin` y `super_admin` tienen
  todos siempre. El rol `staff` se renombró a `supervisor` (`renombrarStaffASupervisor` en `seed_rbac.js`).
- `rubros/eccomerce_distribuidora/catalog_import_config.js`: campos de la importación del catálogo; los límites del
  lector (tamaño, filas, tiempo) son del core: `core/importacion_config.js`.
- `rubros/eccomerce_distribuidora/lista_precios_cliente_config.js`: "Actualizar precios" con el Excel que exporta el
  sistema del cliente (PRE-30 a PRE-39): hojas `LISTA`/`Datos Exportados`, umbrales de revisión y los 6 meses sin precio que
  desactivan un artículo (`producto_distribuidora.inactivo_por_lista`, `variedad_distribuidora.sin_precio_lista_desde`).
  Comparte las tablas de la importación (`importacion_catalogo`, con `opciones.tipo = "precios_cliente"`).
- `core/fiscal_config.js`: condiciones frente al IVA, validación de CUIT/DNI y tipo de factura sugerida; la
  condición de quien factura sale de `proyecto/client_config.js` (`emisorFiscal`, a completar). La facturación con ARCA está documentada, no programada:
  `docs/facturacion-arca.md`; su configuración (variables `ARCA_*`, URLs, estado) está en
  `servidor/src/core/configuracion_servidor/arca.js` y nunca va al frontend. Los precios guardados son FINALES (con IVA); `nota_pedido_item.iva_porcentaje` los desglosa.
- `rubros/eccomerce_distribuidora/unidades_config.js`: unidades de venta, bultos (equivalencia) y el cálculo de bultos/sueltos
  que usan la ficha del artículo, el catálogo y la lista de carga.
- Catálogo en dos niveles (Familia › Categoría). Las marcas son tabla propia (`marca_distribuidora`)
  asociada a familias o categorías (`marca_categoria_distribuidora`); el artículo guarda `marca_id` y
  `producto_distribuidora.marca` es una copia del nombre que mantiene `marcas_distribuidora_service.js`
  (no escribirla a mano). El bootstrap migra marcas en texto viejas (`sincronizarMarcasLegado`).
- Precios: la "General" es `variedad.precio`/`precio_anterior`. Las listas regionales (`lista_precio*`) solo
  guardan excepciones por presentación y aplican por la localidad del perfil del cliente (una localidad, una
  lista). Todo precio que ve o paga un cliente pasa por `listas_precio_service.js` (catálogo, detalle,
  ofertas, carrito y pedido); la gestión ve la General. Oferta = `precio_anterior > precio` de su lista.
- Precio desde el costo (PRE-60 a PRE-70): `variedad.costo_neto` y `variedad.rentabilidad` (sobre el costo) con la
  regla única `rubros/eccomerce_distribuidora/precio_desde_costo.js` (pesos enteros). Son internos: solo se seleccionan
  con `conCostos` para quien tiene `precios.editar`; nunca en la tienda, el carrito ni los pedidos.
- `frontend/src/proyecto/config/`: marca, logos, colores (`theme_config.js`), inicio y footer del cliente.
  `frontend/src/core/config/`: navegación e ingreso.
