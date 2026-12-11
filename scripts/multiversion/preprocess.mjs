// Generates the version-specific READI IGs from ig-src/.
//
//   node scripts/multiversion/preprocess.mjs            -> every enabled version
//   node scripts/multiversion/preprocess.mjs r4 [r5]    -> only the versions named
//   node scripts/multiversion/preprocess.mjs --list     -> enabled versions as JSON (used by CI)
//
// For each version, ig-src/ is copied to igs/readi-<rx>/ with these rules:
//   - a file whose name contains ".liquid." is rendered with LiquidJS, using the variables of
//     context-<Rx>.json, and written without ".liquid." (sushi-config.liquid.yaml -> sushi-config.yaml);
//   - a file whose name contains ".r4." or ".r5." is copied only for that version, without the tag
//     (researchStudy-readi.r5.fsh -> researchStudy-readi.fsh, R5 only); the two rules can be combined;
//   - every other file is copied unchanged.
// igs/ is git-ignored: edit ig-src/ only. The generated directory is emptied on every run, except the
// publisher caches and fsh-generated/ (see KEEP), so that a rebuild stays fast.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Liquid } from "liquidjs";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = path.join(ROOT, "ig-src");

// Add r5 to `enabled` once ig-src/ has its R5 content: CI builds and deploys the enabled versions only.
export const VERSIONS = {
  r4: { context: "context-R4.json", dir: "igs/readi-r4", enabled: true },
  r5: { context: "context-R5.json", dir: "igs/readi-r5", enabled: false },
};
// Kept between runs: publisher caches, and fsh-generated/ (SUSHI cleans it itself; kept for -no-sushi builds)
const KEEP = new Set(["input-cache", "temp", "template", "fsh-generated"]);

export function enabledVersions() {
  return Object.keys(VERSIONS).filter((v) => VERSIONS[v].enabled);
}

// Split a file name into its target name and its tags (liquid, r4, r5).
function parseName(name) {
  const parts = name.split(".");
  if (parts.length < 3) return { name, liquid: false, only: null };
  const middle = parts.slice(1, -1);
  const tags = middle.filter((p) => p === "liquid" || p in VERSIONS);
  const only = tags.filter((t) => t in VERSIONS);
  if (only.length > 1) throw new Error(`${name}: more than one version tag`);
  return {
    name: [parts[0], ...middle.filter((p) => !tags.includes(p)), parts.at(-1)].join("."),
    liquid: tags.includes("liquid"),
    only: only[0] ?? null,
  };
}

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

export function preprocess(version) {
  const cfg = VERSIONS[version];
  if (!cfg) throw new Error(`unknown version ${version} (use ${Object.keys(VERSIONS).join(", ")})`);
  const context = JSON.parse(fs.readFileSync(path.join(ROOT, cfg.context), "utf8"));
  const out = path.join(ROOT, cfg.dir);
  const engine = new Liquid({ strictVariables: false, strictFilters: true });

  fs.mkdirSync(out, { recursive: true });
  for (const entry of fs.readdirSync(out)) {
    if (!KEEP.has(entry)) fs.rmSync(path.join(out, entry), { recursive: true, force: true });
  }

  const written = new Map();
  let rendered = 0;
  let copied = 0;
  for (const file of walk(SRC)) {
    const rel = path.relative(SRC, file);
    const info = parseName(path.basename(rel));
    if (info.only && info.only !== version) continue;
    const target = path.join(path.dirname(rel), info.name);
    if (written.has(target)) {
      throw new Error(`${rel} and ${written.get(target)} both produce ${target} for ${version}`);
    }
    written.set(target, rel);
    const dest = path.join(out, target);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (info.liquid) {
      let text;
      try {
        text = engine.parseAndRenderSync(fs.readFileSync(file, "utf8"), context);
      } catch (e) {
        throw new Error(`${rel}: ${e.message}`);
      }
      fs.writeFileSync(dest, text);
      rendered++;
    } else {
      fs.copyFileSync(file, dest);
      copied++;
    }
  }
  console.log(`${version}: ${cfg.dir} (${rendered} rendered, ${copied} copied)`);
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--list")) {
    console.log(JSON.stringify(enabledVersions()));
  } else {
    try {
      for (const v of args.length ? args : enabledVersions()) preprocess(v);
    } catch (e) {
      console.error(`preprocess: ${e.message}`);
      process.exit(1);
    }
  }
}
