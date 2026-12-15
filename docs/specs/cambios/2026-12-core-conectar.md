# Cambio: reconectar un proyecto con el core (`core_conectar`)

| Estado | Pedido por | Fecha | Spec del módulo |
| --- | --- | --- | --- |
| Hecha | Nahuel | 2026-12-14 | [versiones.md](../core/versiones.md) |

## Por qué

`.git-core/` (el segundo repositorio que une el proyecto con CoreSistem) está en `.gitignore`: no viaja con el
repo. Al clonar un proyecto en otra PC, o si la carpeta se borra, desaparece. `core_estado` dice entonces "sin
conectar al core", y `core_traer` y `core_subir` dejan de servir:

- `core_traer` se niega ("corré primero core_subir").
- `core_subir` crea un `.git-core` vacío, sin historia común con CoreSistem. Desde ahí no se puede saber qué
  cambió de cada lado, y el próximo `core_traer` mostraría todo como distinto o con conflictos.

Hoy le pasa a DistribuCG: tiene el core 1.3.0 (según su `CAMBIOS.md`), pero no tiene `.git-core`.

## Requisitos

| Código | Requisito | Estado |
| --- | --- | --- |
| VER-07 | `node scripts/core_conectar.mjs` sin opciones solo informa: si ya está conectado lo dice y termina; si no, muestra la versión del proyecto (`CAMBIOS.md`) y el punto de CoreSistem con el que lo uniría, sin crear nada. | ✅ |
| VER-08 | Con `--conectar` crea `.git-core` con el remoto de CoreSistem, trae su historia y las etiquetas, y lo apoya en la etiqueta `v<versión del proyecto>`. Si esa etiqueta no existe, usa el último commit de CoreSistem cuyo `CAMBIOS.md` tenga esa versión primero. Si CoreSistem no tiene esa versión (se anotó para subirla y todavía no se publicó), prueba con la siguiente de su `CAMBIOS.md`. | ✅ |
| VER-09 | Si el proyecto no tiene versión, o CoreSistem no tiene ninguna que coincida, no crea nada y explica qué hacer. Si algo falla a mitad de camino, borra el `.git-core` a medio armar. | ✅ |
| VER-10 | Nunca toca los archivos del proyecto ni su repo (`.git`): solo crea `.git-core`. Después, `core_estado`, `core_traer` y `core_subir` funcionan como en un proyecto creado con `nuevo_proyecto --repo`. | ✅ |
| VER-11 | `core_traer` y `core_subir`, cuando no hay `.git-core`, recomiendan `core_conectar` (`core_subir` ya no crea uno vacío). | ✅ |

**Fuera de alcance:** conectar un proyecto que nunca vino del core, y elegir a mano otra versión (`--version`).
Se agrega si hace falta.

**Ajuste al programarlo (2026-12-14):** la primera versión de `CAMBIOS.md` puede ser una que el proyecto anotó
para subir y todavía no está en CoreSistem (le pasó a DistribuCG con la 1.4.0). Entonces se usa la siguiente de la
lista que CoreSistem sí tenga, que es la que el proyecto trajo. Se agregó a VER-08.

## Diseño

- **Script:** `scripts/core_conectar.mjs`, solo con Node y git (sin dependencias nuevas). Reusa `REPO_CORE` de
  `core_lista.mjs` y `versionDe` de `core_version.mjs`. La búsqueda del commit (etiqueta, si no por `CAMBIOS.md`)
  queda en una función exportada para probarla.
- **Cómo se apoya:** `git reset --mixed <commit>` dentro de `.git-core`. El índice queda en el core de esa versión
  y los archivos del proyecto no se tocan. Lo que el proyecto cambió del core y no subió aparece después como
  cambio en `core_subir`, que es lo correcto.
- **Base de datos, API y pantallas:** sin cambios.
- **Permisos de Claude:** `Bash(node scripts/core_conectar.mjs)` (solo informa) va a `allow`; `--conectar`
  (usa la red y crea la carpeta) queda para que lo corra o apruebe el usuario.
- **Versión:** core 1.4.0 (menor: agrega un comando). Se anota en `CAMBIOS.md`, en el README ("Sincronizar el
  core") y en `scripts/mapa.mjs`.

## Tareas

1. [x] Tests VER-07 a VER-11 en `core_versiones.test.mjs`, con un CoreSistem falso en una carpeta temporal (un
   repo git local con dos versiones etiquetadas), sin red.
2. [x] `scripts/core_conectar.mjs` y los avisos de `core_traer`/`core_subir`.
3. [x] README, `mapa.mjs`, `CAMBIOS.md` 1.4.0 y el permiso en `.claude/settings.json`.
4. [x] `node scripts/verificar.mjs` en verde.
5. [ ] Correr `core_conectar --conectar` en DistribuCG y comprobar que `core_estado` diga "al día".
6. [x] Pasar VER-07 a VER-11 a `versiones.md` y marcar este cambio como hecho. [ ] Subir con `core_subir --subir` (lo decide el usuario).

## Riesgos

- **Elegir mal el punto de apoyo** (por ejemplo, un proyecto que dice 1.3.0 pero trajo a medias): `core_subir`
  mostraría como "cambios del proyecto" cosas que en realidad son del core. Se mitiga mostrando la lista antes de
  subir, como ya hace `core_subir` sin `--subir`.
- **Sin red o sin acceso a GitHub:** el fetch falla; VER-09 borra lo creado y no queda nada a medias.
- **Fin de línea en Windows:** se usa el mismo `core.safecrlf=false` que los otros scripts.
