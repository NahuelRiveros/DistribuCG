import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  compararVersiones, exigirVersionNueva, leerCambios, resumirCambios, tareasPendientes, tipoDeCambio, validarCambios, versionDe,
} from "../../scripts/core_version.mjs";
import { conectar, crearGitCore } from "../../scripts/core_conectar.mjs";

// VER: versiones del core. Spec: docs/specs/core/versiones.md.
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const leer = (relativo) => readFileSync(path.join(raiz, relativo), "utf8");

const EJEMPLO = `# Cambios del core

## 2.0.0 — 2026-12-10

- El tema se lee de theme_config.js.

Hacer en el proyecto:
- Agregar \`estilo\` en theme_config.js,
  con el valor null si no se usa.

## 1.1.0 — 2026-12-01

- Agrega la vitrina del kit.

## 1.0.0 — 2026-11-30

- Primera versión.
`;

test("VER-01: CAMBIOS.md del core tiene versiones válidas, la más nueva arriba", () => {
  assert.deepEqual(validarCambios(leer("CAMBIOS.md")), []);
  assert.match(versionDe(leer("CAMBIOS.md")), /^\d+\.\d+\.\d+$/);
  assert.ok(leer("core_lista.txt").includes("!CAMBIOS.md"), "CAMBIOS.md viaja con el core");

  const entradas = leerCambios(EJEMPLO);
  assert.deepEqual(entradas.map((e) => e.version), ["2.0.0", "1.1.0", "1.0.0"]);
  assert.deepEqual(entradas[0].hacer, ["Agregar `estilo` en theme_config.js, con el valor null si no se usa."]);
  assert.match(validarCambios("## 1.0.0 — 2026-11-30\n- a\n\n## 1.1.0 — 2026-12-01\n- b\n")[0], /1\.0\.0 tiene que ser mayor que 1\.1\.0/);
  assert.match(validarCambios("## 1.0.0\n- a\n")[0], /falta la fecha/);
  assert.match(validarCambios("## 1.0.0 — 2026-11-30\n")[0], /no dice qué cambió/);
  assert.match(validarCambios("# nada")[0], /No hay ninguna versión/);
});

test("VER-02: mayor, menor y parche; se compara número por número", () => {
  assert.equal(compararVersiones("1.10.0", "1.9.0"), 1);
  assert.equal(compararVersiones("1.0.0", "1.0.0"), 0);
  assert.equal(compararVersiones(null, "1.0.0"), -1);
  assert.equal(tipoDeCambio("1.2.3", "2.0.0"), "mayor");
  assert.equal(tipoDeCambio("1.2.3", "1.3.0"), "menor");
  assert.equal(tipoDeCambio("1.2.3", "1.2.4"), "parche");
});

test("VER-03: traer muestra de qué versión a cuál, lo que trae y lo que hay que hacer", () => {
  const lineas = resumirCambios(EJEMPLO, "1.0.0").join("\n");
  assert.match(lineas, /Versión del core: 1\.0\.0 → 2\.0\.0 \(⚠ versión mayor/);
  assert.match(lineas, /Agrega la vitrina del kit/);
  assert.match(lineas, /⚠ Hacer en el proyecto: Agregar `estilo`/);
  assert.doesNotMatch(lineas, /Primera versión/, "lo que el proyecto ya tiene no se repite");
  assert.deepEqual(tareasPendientes(EJEMPLO, "1.1.0"), ["2.0.0: Agregar `estilo` en theme_config.js, con el valor null si no se usa."]);
  assert.deepEqual(tareasPendientes(EJEMPLO, "2.0.0"), []);
  assert.match(resumirCambios(EJEMPLO, "2.0.0")[0], /sin versión nueva/);

  const sinVersion = resumirCambios(EJEMPLO, null).join("\n");
  assert.match(sinVersion, /sin versión → 2\.0\.0 \(el proyecto todavía no tenía versión\)/);
  assert.doesNotMatch(sinVersion, /vitrina/, "quien recién se conecta ve solo la versión actual");

  const traer = leer("scripts/core_traer.mjs");
  assert.match(traer, /resumirCambios\(/);
  assert.match(traer, /tareasPendientes\(/);
});

test("VER-05 y VER-06: no se publica ni se sube sin una versión nueva", () => {
  assert.equal(exigirVersionNueva("1.1.0", "1.0.0"), null);
  assert.equal(exigirVersionNueva("1.0.0", null), null);
  assert.match(exigirVersionNueva("1.0.0", "1.0.0"), /sigue en 1\.0\.0/);
  assert.match(exigirVersionNueva(null, "1.0.0"), /no tiene versión/);
  assert.match(leer("scripts/core_subir.mjs"), /exigirVersionNueva\(/);
  const probar = leer("scripts/core_probar.mjs");
  assert.match(probar, /exigirVersionNueva\(/);
  // Primero se sueltan los enlaces a node_modules y recién después se borra la copia.
  assert.ok(probar.indexOf("fs.unlinkSync(enlace)") < probar.indexOf("fs.rmSync(copia"), "nunca borrar a través del enlace");
});

// ── VER-07 a VER-11: reconectar con el core (spec: docs/specs/cambios/2026-12-core-conectar.md) ──
// Un CoreSistem falso en una carpeta temporal: 1.0.0 con etiqueta, 1.1.0 sin etiqueta y 1.2.0 con etiqueta. Sin red.
const sinVariablesGit = () => Object.fromEntries(Object.entries(process.env).filter(([clave]) => !clave.startsWith("GIT_")));
const gitEn = (cwd, ...params) => execFileSync("git", [
  "-c", "user.name=Prueba", "-c", "user.email=prueba@ejemplo.com", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", ...params,
], { cwd, encoding: "utf8", env: sinVariablesGit(), stdio: ["ignore", "pipe", "pipe"] }).trim();
const cambiosCon = (...versiones) => `# Cambios del core\n\n${versiones.map((v) => `## ${v} — 2026-12-01\n\n- Algo.\n`).join("\n")}`;
const temporal = (prefijo) => mkdtempSync(path.join(os.tmpdir(), prefijo));

function armarCore() {
  const dir = temporal("core-falso-");
  gitEn(dir, "init", "-q", "-b", "main");
  const versionar = (versiones, kit, etiqueta) => {
    writeFileSync(path.join(dir, "CAMBIOS.md"), cambiosCon(...versiones));
    writeFileSync(path.join(dir, "kit.js"), kit);
    gitEn(dir, "add", "-A");
    gitEn(dir, "commit", "-q", "-m", versiones[0]);
    if (etiqueta) gitEn(dir, "tag", `v${versiones[0]}`);
    return gitEn(dir, "rev-parse", "HEAD");
  };
  return {
    dir,
    v100: versionar(["1.0.0"], "export const v = 1;\n", true),
    v110: versionar(["1.1.0", "1.0.0"], "export const v = 2;\n", false),
    v120: versionar(["1.2.0", "1.1.0", "1.0.0"], "export const v = 3;\n", true),
  };
}

function armarProyecto(...versiones) {
  const dir = temporal("proyecto-falso-");
  gitEn(dir, "init", "-q", "-b", "main");
  if (versiones[0]) writeFileSync(path.join(dir, "CAMBIOS.md"), cambiosCon(...versiones));
  writeFileSync(path.join(dir, "kit.js"), "export const v = 'cambiado en el proyecto';\n");
  gitEn(dir, "add", "-A");
  gitEn(dir, "commit", "-q", "-m", "inicio");
  return dir;
}

const borrar = (...dirs) => { for (const dir of dirs) rmSync(dir, { recursive: true, force: true }); };
const headDelCore = (raiz) => crearGitCore(raiz)(["rev-parse", "HEAD"]);

test("VER-07: sin --conectar solo informa y no crea nada", () => {
  const core = armarCore();
  const proyecto = armarProyecto("1.0.0");
  try {
    const informe = conectar({ raiz: proyecto, repo: core.dir });
    assert.equal(informe.ok, true);
    assert.match(informe.mensaje, /Versión del proyecto: 1\.0\.0/);
    assert.match(informe.mensaje, /etiqueta v1\.0\.0/);
    assert.equal(existsSync(path.join(proyecto, ".git-core")), false, "informar no crea .git-core");

    mkdirSync(path.join(proyecto, ".git-core"));
    assert.match(conectar({ raiz: proyecto, repo: core.dir, aplicar: true }).mensaje, /ya está conectado/);
  } finally { borrar(core.dir, proyecto); }
});

test("VER-08: --conectar se apoya en la etiqueta de la versión o, sin etiqueta, en el commit que la anota", () => {
  const core = armarCore();
  const conEtiqueta = armarProyecto("1.0.0");
  const sinEtiqueta = armarProyecto("1.1.0");
  try {
    const r1 = conectar({ raiz: conEtiqueta, repo: core.dir, aplicar: true });
    assert.equal(r1.ok, true, r1.mensaje);
    assert.equal(headDelCore(conEtiqueta), core.v100);
    assert.match(r1.mensaje, /etiqueta v1\.0\.0/);

    const r2 = conectar({ raiz: sinEtiqueta, repo: core.dir, aplicar: true });
    assert.equal(r2.ok, true, r2.mensaje);
    assert.equal(headDelCore(sinEtiqueta), core.v110, "el último commit cuyo CAMBIOS.md empieza en 1.1.0");
    assert.equal(crearGitCore(sinEtiqueta)(["rev-list", "--count", "HEAD..origin/main"]), "1", "core_traer verá solo la 1.2.0");

    // La primera versión todavía no se subió: se apoya en la siguiente de su CAMBIOS.md que CoreSistem tenga.
    const sinPublicar = armarProyecto("1.5.0", "1.0.0");
    try {
      assert.match(conectar({ raiz: sinPublicar, repo: core.dir }).mensaje, /etiqueta v1\.0\.0 de CoreSistem \(la 1\.5\.0 todavía no está publicada\)/);
      assert.equal(conectar({ raiz: sinPublicar, repo: core.dir, aplicar: true }).ok, true);
      assert.equal(headDelCore(sinPublicar), core.v100);
    } finally { borrar(sinPublicar); }
  } finally { borrar(core.dir, conEtiqueta, sinEtiqueta); }
});

test("VER-09: sin versión, con una versión que el core no tiene o sin acceso, no queda nada a medias", () => {
  const core = armarCore();
  const sinVersion = armarProyecto(null);
  const inexistente = armarProyecto("9.9.9");
  try {
    const r1 = conectar({ raiz: sinVersion, repo: core.dir, aplicar: true });
    assert.equal(r1.ok, false);
    assert.match(r1.mensaje, /no tiene versión del core/);
    assert.equal(existsSync(path.join(sinVersion, ".git-core")), false);

    const r2 = conectar({ raiz: inexistente, repo: core.dir, aplicar: true });
    assert.equal(r2.ok, false);
    assert.match(r2.mensaje, /no tiene la versión 9\.9\.9 ni ninguna anterior/);
    assert.equal(existsSync(path.join(inexistente, ".git-core")), false, "se borra el .git-core a medio armar");

    const r3 = conectar({ raiz: inexistente, repo: path.join(core.dir, "no-existe"), aplicar: true });
    assert.equal(r3.ok, false);
    assert.equal(existsSync(path.join(inexistente, ".git-core")), false);
  } finally { borrar(core.dir, sinVersion, inexistente); }
});

test("VER-10: conectar no toca los archivos ni el repo del proyecto", () => {
  const core = armarCore();
  const proyecto = armarProyecto("1.0.0");
  try {
    const head = gitEn(proyecto, "rev-parse", "HEAD");
    assert.equal(conectar({ raiz: proyecto, repo: core.dir, aplicar: true }).ok, true);
    assert.equal(readFileSync(path.join(proyecto, "kit.js"), "utf8"), "export const v = 'cambiado en el proyecto';\n");
    assert.equal(gitEn(proyecto, "rev-parse", "HEAD"), head);
    assert.equal(gitEn(proyecto, "status", "--porcelain", "--", "kit.js", "CAMBIOS.md"), "");
    // Lo que el proyecto cambió del core aparece como cambio para core_subir.
    assert.equal(crearGitCore(proyecto)(["diff", "--name-only"]), "kit.js");
  } finally { borrar(core.dir, proyecto); }
});

test("VER-11: traer y subir, sin .git-core, recomiendan core_conectar", () => {
  for (const script of ["scripts/core_traer.mjs", "scripts/core_subir.mjs", "scripts/core_estado.mjs"]) {
    assert.match(leer(script), /core_conectar\.mjs/, script);
  }
  assert.doesNotMatch(leer("scripts/core_subir.mjs"), /\["init"/, "core_subir ya no crea un .git-core vacío");
});
