// Reconecta este proyecto con CoreSistem cuando le falta .git-core (una copia nueva del repo, o la carpeta se borró).
// .git-core está en .gitignore: no viaja con el repo. Sin él, core_traer y core_subir no saben qué cambió de cada lado.
// Spec: docs/specs/cambios/2026-12-core-conectar.md (VER-07 a VER-10).
//
// Uso (desde la raíz):
//   node scripts/core_conectar.mjs            → dice si está conectado y con qué versión de CoreSistem lo uniría
//   node scripts/core_conectar.mjs --conectar → crea .git-core apoyado en esa versión (usa la red)
//
// Solo crea .git-core: los archivos del proyecto y su repo no se tocan. Después, lo que el proyecto cambió del core
// y no subió aparece en core_subir, y lo que CoreSistem tiene de nuevo, en core_traer.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RAIZ, REPO_CORE } from "./core_lista.mjs";
import { compararVersiones, leerCambios, versionDe } from "./core_version.mjs";

// Sin las variables GIT_* de quien llama: un hook de git las deja puestas y apuntarían al repo del proyecto.
const entornoSinGit = (extra) => ({
  ...Object.fromEntries(Object.entries(process.env).filter(([clave]) => !clave.startsWith("GIT_"))),
  ...extra,
});

/** git sobre el repo del core (.git-core) con la carpeta del proyecto como carpeta de trabajo. */
export function crearGitCore(raiz) {
  const env = entornoSinGit({ GIT_DIR: path.join(raiz, ".git-core"), GIT_WORK_TREE: raiz });
  return (params) => execFileSync("git", ["-c", "core.safecrlf=false", ...params], {
    cwd: raiz, encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

/** VER-08: el commit de CoreSistem de `version`: su etiqueta o, si no hay, el último cuyo CAMBIOS.md la tenga primero. */
export function buscarPunto(gitCore, version) {
  try {
    return { commit: gitCore(["rev-parse", "-q", "--verify", `refs/tags/v${version}^{commit}`]), por: `la etiqueta v${version}` };
  } catch { /* sin etiqueta: se busca en la historia */ }
  for (const commit of gitCore(["rev-list", "origin/main"]).split("\n").filter(Boolean)) {
    let deEseCommit;
    try { deEseCommit = versionDe(gitCore(["show", `${commit}:CAMBIOS.md`])); } catch { continue; }
    if (deEseCommit === version) return { commit, por: `el último commit que anota la versión ${version}` };
    // De la más nueva a la más vieja: pasada la versión buscada, ya no aparece.
    if (deEseCommit && compararVersiones(deEseCommit, version) < 0) break;
  }
  return null;
}

// Todas las versiones de su CAMBIOS.md, de la más nueva a la más vieja. La primera puede no estar todavía en
// CoreSistem (se anotó para subirla); entonces se usa la siguiente que sí esté: es la que el proyecto trajo.
const versionesDelProyecto = (raiz) => {
  const archivo = path.join(raiz, "CAMBIOS.md");
  return fs.existsSync(archivo) ? leerCambios(fs.readFileSync(archivo, "utf8")).map((e) => e.version) : [];
};

/** VER-07 a VER-10. Devuelve { ok, mensaje, version?, commit? }; con `aplicar` crea .git-core. */
export function conectar({ raiz = RAIZ, repo = REPO_CORE, aplicar = false } = {}) {
  const carpeta = path.join(raiz, ".git-core");
  if (fs.existsSync(carpeta)) {
    return { ok: true, mensaje: "Este proyecto ya está conectado al core (.git-core existe). Ver: node scripts/core_estado.mjs" };
  }
  const versiones = versionesDelProyecto(raiz);
  const version = versiones[0];
  if (!version) {
    return {
      ok: false,
      mensaje: "Este proyecto no tiene versión del core (falta CAMBIOS.md o su primera línea \"## x.y.z — fecha\"), "
        + "así que no se sabe desde dónde conectarlo. Si vino de CoreSistem, recuperá su CAMBIOS.md del historial de git.",
    };
  }

  if (!aplicar) {
    let punto = `el último commit de CoreSistem que anote la versión ${version}`;
    try {
      const etiquetas = execFileSync("git", ["ls-remote", "--tags", repo], {
        encoding: "utf8", env: entornoSinGit({}), stdio: ["ignore", "pipe", "pipe"],
      });
      const conEtiqueta = versiones.find((v) => etiquetas.includes(`refs/tags/v${v}\n`) || etiquetas.endsWith(`refs/tags/v${v}`));
      if (conEtiqueta === version) punto = `la etiqueta v${version} de CoreSistem`;
      else if (conEtiqueta) punto = `la etiqueta v${conEtiqueta} de CoreSistem (la ${version} todavía no está publicada)`;
    } catch { punto += " (no se pudo consultar CoreSistem ahora)"; }
    return {
      ok: true,
      version,
      mensaje: `Sin conectar al core. Versión del proyecto: ${version}.\n`
        + `Con --conectar se crea .git-core apoyado en ${punto}. Los archivos del proyecto no se tocan.\n`
        + "Para hacerlo: node scripts/core_conectar.mjs --conectar",
    };
  }

  const gitCore = crearGitCore(raiz);
  try {
    gitCore(["init", "-q", "-b", "main"]);
    gitCore(["remote", "add", "origin", repo]);
    gitCore(["fetch", "-q", "--tags", "origin"]);
    let punto = null;
    for (const candidata of versiones) if ((punto = buscarPunto(gitCore, candidata))) break;
    if (!punto) throw new Error(`CoreSistem no tiene la versión ${version} ni ninguna anterior de CAMBIOS.md.`);
    // --mixed: solo el índice del core queda en esa versión; la carpeta de trabajo (el proyecto) no se toca.
    gitCore(["reset", "-q", "--mixed", punto.commit]);
    return {
      ok: true,
      version,
      commit: punto.commit,
      mensaje: `Conectado al core: .git-core apoyado en ${punto.por} (${punto.commit.slice(0, 7)}).\n`
        + "Ahora: node scripts/core_estado.mjs (cómo está) · core_traer.mjs (qué hay nuevo) · core_subir.mjs (qué cambió acá).",
    };
  } catch (error) {
    // VER-09: nada a medias. La carpeta no existía antes de esta corrida (se comprobó arriba).
    fs.rmSync(carpeta, { recursive: true, force: true });
    const detalle = (error.stderr?.toString().trim() || error.message).split("\n")[0];
    return { ok: false, mensaje: `No se pudo conectar; no quedó nada creado. ${detalle}` };
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const resultado = conectar({ aplicar: process.argv.includes("--conectar") });
  console.log(resultado.mensaje);
  process.exit(resultado.ok ? 0 : 1);
}
