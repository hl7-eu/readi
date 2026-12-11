// Preprocesses and builds the READI IGs with the HL7 IG Publisher.
//
//   node scripts/multiversion/build.mjs [r4|4.0.1] [r5|5.0.0] [options]   (npm run build -- [r4] [options])
//   node scripts/multiversion/build.mjs --update-publisher                 (only update publisher.jar)
//
// Without a version, every enabled version is built (see VERSIONS in preprocess.mjs).
// Options:
//   --tx <url>          terminology server (default: https://tx.fhir.org if reachable, otherwise none)
//   --notx              build without a terminology server (-tx n/a): faster, but terminology is not checked
//   --nosushi           do not run SUSHI (uses the existing fsh-generated/)
//   --jekyll            only re-run Jekyll on the pages of the last build (no preprocessing, no publisher)
//   --preprocess-only   only generate igs/readi-<rx>/
//   --update-publisher  download the latest publisher.jar to the central location first
//   --no-update-check   do not check whether publisher.jar is the latest release
//
// publisher.jar is looked up, in this order, in igs/readi-<rx>/input-cache/, igs/ and the central
// location $FHIR_PUBLISHER_HOME or ~/.fhir/tools/publisher/ (shared by all IGs on the machine, as
// for the HL7 _build scripts). The central copy is downloaded when missing and replaced when a newer
// release exists; the other two are deliberate overrides, only reported when outdated.
// Same behaviour as _preProcessAndCheckAll.sh in hl7-eu/base-multi-versions, in one cross-platform
// implementation; the .sh/.ps1 scripts at the root of this repository only call this file.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { VERSIONS, enabledVersions, preprocess, ROOT } from "./preprocess.mjs";

const PUBLISHER_URL = "https://github.com/HL7/fhir-ig-publisher/releases/latest/download/publisher.jar";
const PUBLISHER_API = "https://api.github.com/repos/HL7/fhir-ig-publisher/releases/latest";
const DEFAULT_TX = "https://tx.fhir.org";
const centralDir = process.env.FHIR_PUBLISHER_HOME || path.join(os.homedir(), ".fhir", "tools", "publisher");
const centralJar = path.join(centralDir, "publisher.jar");
const ALIASES = { "4.0.1": "r4", "5.0.0": "r5" };

function fail(msg) {
  console.error(`build: ${msg}`);
  process.exit(1);
}

// ---- arguments
const flags = new Set();
const versions = [];
let tx = null;
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--tx") {
    tx = argv[++i] ?? fail("--tx needs a URL");
  } else if (a.startsWith("--")) {
    flags.add(a);
  } else {
    versions.push(ALIASES[a] ?? a);
  }
}
const known = ["--notx", "--nosushi", "--jekyll", "--preprocess-only", "--update-publisher", "--no-update-check"];
for (const f of flags) if (!known.includes(f)) fail(`unknown option ${f} (use --tx <url>, ${known.join(", ")})`);
for (const v of versions) {
  if (!VERSIONS[v]) fail(`unknown version ${v} (use ${Object.keys(VERSIONS).join(", ")} or 4.0.1, 5.0.0)`);
}

// shell: needed on Windows for commands installed as .bat/.cmd wrappers (jekyll); not for java,
// so that paths with spaces are passed unchanged
function run(cmd, cmdArgs, cwd, shell = false) {
  console.log(`> ${cmd} ${cmdArgs.join(" ")}   (in ${path.relative(ROOT, cwd) || "."})`);
  const r = spawnSync(cmd, cmdArgs, { cwd, stdio: "inherit", shell: shell && process.platform === "win32" });
  if (r.status !== 0) fail(`${cmd} exited with ${r.status ?? r.error}`);
}

// ---- publisher.jar
async function download() {
  fs.mkdirSync(centralDir, { recursive: true });
  console.log(`Downloading ${PUBLISHER_URL} -> ${centralJar} (~200 MB)`);
  const res = await fetch(PUBLISHER_URL);
  if (!res.ok) fail(`downloading the IG Publisher failed: HTTP ${res.status}`);
  const tmp = `${centralJar}.download`;
  fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
  fs.renameSync(tmp, centralJar);
  console.log(`IG Publisher updated: ${centralJar}`);
}

let latest; // looked up once; null when offline
async function latestVersion() {
  if (latest === undefined) {
    try {
      const res = await fetch(PUBLISHER_API, { signal: AbortSignal.timeout(10000) });
      latest = res.ok ? (await res.json()).tag_name : null;
    } catch {
      latest = null;
    }
  }
  return latest;
}

function jarVersion(jar) {
  const r = spawnSync("java", ["-jar", jar, "-v"], { encoding: "utf8" });
  return (r.stdout || "").trim();
}

async function publisherJar(igDir) {
  const candidates = [path.join(igDir, "input-cache", "publisher.jar"), path.join(ROOT, "igs", "publisher.jar"), centralJar];
  let jar = candidates.find((c) => fs.existsSync(c));
  if (!jar) {
    console.log("IG Publisher not found: downloading it to the central location");
    await download();
    return centralJar;
  }
  if (!flags.has("--no-update-check")) {
    const want = await latestVersion();
    const have = jarVersion(jar);
    if (!want) {
      console.log(`Latest IG Publisher version could not be determined (offline?), keeping ${jar}`);
    } else if (have === want) {
      console.log(`IG Publisher ${have} is up to date (${jar})`);
    } else if (jar === centralJar) {
      console.log(`IG Publisher ${have} is outdated (latest: ${want})`);
      await download();
    } else {
      console.warn(`WARNING: IG Publisher ${have} in ${jar} is outdated (latest: ${want}).`);
      console.warn("         It takes precedence over the central copy and is not updated: remove it to use the central one.");
    }
  }
  return jar;
}

// ---- terminology server: curl-like check instead of ping (ICMP is often blocked)
async function txServer() {
  if (flags.has("--notx")) return "n/a";
  if (tx) return tx;
  try {
    const res = await fetch(DEFAULT_TX, { method: "HEAD", signal: AbortSignal.timeout(10000) });
    if (res.status < 500) return DEFAULT_TX;
  } catch {
    // unreachable
  }
  console.warn(`WARNING: ${DEFAULT_TX} is not reachable, building without terminology server.`);
  console.warn("         Terminology content will not publish correctly.");
  return "n/a";
}

// ---- main
if (flags.has("--update-publisher")) {
  await download();
  if (!versions.length && flags.size === 1) process.exit(0);
}

const selected = versions.length ? versions : enabledVersions();
const needsPublisher = !flags.has("--jekyll") && !flags.has("--preprocess-only");
const txUrl = needsPublisher ? await txServer() : null;

for (const v of selected) {
  const igDir = path.join(ROOT, VERSIONS[v].dir);
  console.log("=".repeat(90));
  if (flags.has("--jekyll")) {
    run("jekyll", ["build", "-s", "temp/pages", "-d", "output"], igDir, true);
    continue;
  }
  try {
    preprocess(v);
  } catch (e) {
    fail(`preprocess: ${e.message}`);
  }
  if (!needsPublisher) continue;
  const pubArgs = ["-Xmx4g", "-Dfile.encoding=UTF-8", "-jar", await publisherJar(igDir), "-ig", ".", "-tx", txUrl];
  if (flags.has("--nosushi")) pubArgs.push("-no-sushi");
  run("java", pubArgs, igDir);
  // The publisher can end with exit code 0 after "Publishing Content Failed": check its QA page
  const qa = path.join(igDir, "output", "qa.html");
  if (!fs.existsSync(qa)) fail(`${v}: the IG Publisher did not produce output/qa.html (see the log above)`);
  console.log(`${v}: open ${path.join(VERSIONS[v].dir, "output", "index.html")} (QA: output/qa.html)`);
}
