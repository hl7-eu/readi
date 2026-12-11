// Preprocesses and builds the READI IGs with the HL7 IG Publisher.
//
//   node scripts/multiversion/build.mjs [r4] [r5] [options]     (npm run build -- [r4] [options])
//
// Without a version, every enabled version is built (see VERSIONS in preprocess.mjs).
// Options:
//   --notx              build without a terminology server (-tx n/a)
//   --nosushi           do not run SUSHI (uses the existing fsh-generated/)
//   --jekyll            only re-run Jekyll on the pages of the last build (no preprocessing, no publisher)
//   --preprocess-only   only generate igs/readi-<rx>/
//   --update-publisher  download the latest publisher.jar first
//
// publisher.jar is taken from igs/readi-<rx>/input-cache/ if present, otherwise from
// $FHIR_PUBLISHER_HOME or ~/.fhir/tools/publisher/ (shared by all IGs on the machine); it is
// downloaded there when missing.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { VERSIONS, enabledVersions, preprocess, ROOT } from "./preprocess.mjs";

const PUBLISHER_URL = "https://github.com/HL7/fhir-ig-publisher/releases/latest/download/publisher.jar";
const centralDir = process.env.FHIR_PUBLISHER_HOME || path.join(os.homedir(), ".fhir", "tools", "publisher");
const centralJar = path.join(centralDir, "publisher.jar");

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const known = ["--notx", "--nosushi", "--jekyll", "--preprocess-only", "--update-publisher"];
for (const f of flags) if (!known.includes(f)) fail(`unknown option ${f} (use ${known.join(", ")})`);
const versions = args.filter((a) => !a.startsWith("--"));

function fail(msg) {
  console.error(`build: ${msg}`);
  process.exit(1);
}

// shell: needed on Windows for commands installed as .bat/.cmd wrappers (jekyll); not for java,
// so that paths with spaces are passed unchanged
function run(cmd, cmdArgs, cwd, shell = false) {
  console.log(`> ${cmd} ${cmdArgs.join(" ")}   (in ${path.relative(ROOT, cwd) || "."})`);
  const r = spawnSync(cmd, cmdArgs, { cwd, stdio: "inherit", shell: shell && process.platform === "win32" });
  if (r.status !== 0) fail(`${cmd} exited with ${r.status ?? r.error}`);
}

async function download() {
  fs.mkdirSync(centralDir, { recursive: true });
  console.log(`Downloading ${PUBLISHER_URL} -> ${centralJar}`);
  const res = await fetch(PUBLISHER_URL);
  if (!res.ok) fail(`download failed: HTTP ${res.status}`);
  const tmp = `${centralJar}.download`;
  fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
  fs.renameSync(tmp, centralJar);
}

async function publisherJar(igDir) {
  const local = path.join(igDir, "input-cache", "publisher.jar");
  if (fs.existsSync(local)) return local;
  if (!fs.existsSync(centralJar)) await download();
  return centralJar;
}

if (flags.has("--update-publisher")) await download();

for (const v of versions.length ? versions : enabledVersions()) {
  if (!VERSIONS[v]) fail(`unknown version ${v} (use ${Object.keys(VERSIONS).join(", ")})`);
  const igDir = path.join(ROOT, VERSIONS[v].dir);
  if (flags.has("--jekyll")) {
    run("jekyll", ["build", "-s", "temp/pages", "-d", "output"], igDir, true);
    continue;
  }
  try {
    preprocess(v);
  } catch (e) {
    fail(`preprocess: ${e.message}`);
  }
  if (flags.has("--preprocess-only")) continue;
  const pubArgs = ["-Xmx4g", "-Dfile.encoding=UTF-8", "-jar", await publisherJar(igDir), "-ig", "."];
  if (flags.has("--notx")) pubArgs.push("-tx", "n/a");
  if (flags.has("--nosushi")) pubArgs.push("-no-sushi");
  run("java", pubArgs, igDir);
  console.log(`${v}: open ${path.join(VERSIONS[v].dir, "output", "index.html")}`);
}
