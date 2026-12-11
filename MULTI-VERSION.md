# Working with the multi-version READI repository

This repository (`hl7-eu/readi`) holds the sources of the READI FHIR Implementation Guide for **several FHIR
versions**. It is not itself an IG: the version-specific IGs are generated from it and published, by CI, to
their own repositories, where the FHIR auto-builder builds them.

```text
┌───────────────────────────┐
│  github.com/hl7-eu/readi  │   sources (ig-src/), tooling, examples, mapping sources
└─────────────┬─────────────┘
              │  CI (.github/workflows/deploy-igs.yml), on every push
              ├──────────►  github.com/hl7-eu/readi-r4  ──►  https://build.fhir.org/ig/hl7-eu/readi-r4
              └──────────►  github.com/hl7-eu/readi-r5  ──►  https://build.fhir.org/ig/hl7-eu/readi-r5
```

It follows the approach of [hl7-eu/base-multi-versions](https://github.com/hl7-eu/base-multi-versions)
(HL7 Europe Base and Core), with the same script names and template syntax. The differences are listed at
the end of this page.

## The golden rule

**Edit `ig-src/` only.**

- `igs/readi-r4` and `igs/readi-r5` are generated (and git-ignored): every preprocessing run empties and
  recreates them, so changes made there are lost.
- The `readi-r4` and `readi-r5` repositories are overwritten by CI on every push: never edit them, and open
  issues and pull requests here.
- Never put scripts or programs (`.sh`, `.bat`, `.ps1`, `.jar`, …) in `ig-src/`: they would be copied to the
  generated IG repositories, and the IG Publisher refuses IGs whose repository contains them. The scripts of
  this page live at the root of this repository, which is not an IG.

## How the generation works

```text
ig-src/  +  context-R4.json   ──preprocessing──►   igs/readi-r4/   ──IG Publisher──►   igs/readi-r4/output/
ig-src/  +  context-R5.json   ──preprocessing──►   igs/readi-r5/   ──IG Publisher──►   igs/readi-r5/output/
```

Preprocessing (`scripts/multiversion/preprocess.mjs`) copies `ig-src/` to `igs/readi-<rx>/`, file by file:

| File name in `ig-src/` | What happens | Example |
|---|---|---|
| contains `.liquid.` | rendered with [LiquidJS](https://liquidjs.com/) using `context-<Rx>.json`, written without `.liquid.` | `sushi-config.liquid.yaml` → `sushi-config.yaml` |
| contains `.r4.` or `.r5.` | copied **only** for that version, without the tag | `group-readi.r5.fsh` → `group-readi.fsh` (R5 only) |
| anything else | copied unchanged to every version | `location-readi.fsh` |

The two tags can be combined (`foo.r5.liquid.fsh`). Two source files producing the same target file for a
version (e.g. `foo.fsh` and `foo.r4.fsh`) stop the preprocessing with an error.

**Which mechanism to use:**

- the file is the same for every version → no tag;
- a few lines differ → `.liquid.` with the patterns below (e.g. `evidenceVariable-readi.liquid.fsh`,
  `group-extensions.liquid.fsh`, `sushi-config.liquid.yaml`);
- most of the file differs → one file per version, `.r4.` / `.r5.` (e.g. `researchStudy-readi.r4.fsh` uses
  the R5 cross-version extensions, `researchStudy-readi.r5.fsh` the native R5 elements);
- the file exists in one version only → `.r4.` / `.r5.` (e.g. `alias-extensions.r4.fsh`, the R4 example
  `Bundle-readi-sample-1-r4.r4.json`).

## Writing version-specific content (`.liquid.` files)

The variables come from `context-R4.json` / `context-R5.json`:

| Variable | R4 | R5 |
|---|---|---|
| `isR4` / `isR5` | `true` / `false` | `false` / `true` |
| `fhirVersion` | `4.0.1` | `5.0.0` |
| `r-code` / `R-code` | `r4` / `R4` | `r5` / `R5` |
| `ig-suffix` | `""` | `-r5` (package id `hl7.eu.fhir.readi-r5`, canonical `http://hl7.eu/fhir/ig/readi-r5`) |
| `repo` | `readi-r4` | `readi-r5` |
| `R4` / `R5` | `""` / `//R5` | `//R4` / `""` |
| `R4-yaml` / `R5-yaml` | *(undefined)* / `# R5` | `# R4` / *(undefined)* |
| `R ` (trailing space) | `""` | `""` |

An unknown variable renders as an empty string, which the comment markers rely on.

**Blocks**, when a part differs:

```text
{% if isR4 %}
* extension contains $evidenceVariable-category-r5 named classifier 0..*
{% endif %}
{% if isR5 %}
* category ^short = "Classification of the variable (e.g. measurement)"
{% endif %}
```

Indentation stays in place, but line numbers in SUSHI messages no longer match the source.

**Line markers**, when single lines differ: `{{R4}}` / `{{R5}}` comment the line out in the other version
(`//R5* ...` is a FSH comment), and line numbers are preserved:

```text
{{R4}}* valueCode from http://hl7.org/fhir/uv/xver/ValueSet/R5-characteristic-combination-for-R4 (required)
{{R5}}* valueCode from http://hl7.org/fhir/ValueSet/characteristic-combination (required)
  * ^short = "all-of | any-of | at-least | at-most | statistical | net-effect | dataset"
```

`{{R }}` renders as nothing in both versions: put it in front of the shared lines of a marked block to keep
the columns aligned. In `sushi-config.yaml` and `ig.ini`, where `//` is not a comment, use `{{R4-yaml}}` /
`{{R5-yaml}}`, which render as `#`.

**Inline values:** `{{fhirVersion}}`, `{{R-code}}`, `{{ig-suffix}}`, e.g.
`canonical: http://hl7.eu/fhir/ig/readi{{ig-suffix}}`.

### Extension URLs

The extensions defined by this guide have the **same URL in every FHIR version**,
`http://hl7.eu/fhir/ig/readi/StructureDefinition/<id>`, so the same instance data works with the R4 and
the R5 IG. Each extension sets it with `* insert ReadiExtensionUrl(<id>)` (in
`ig-src/input/fsh/rulesSet/rulesSet-common.fsh`). Because that URL differs from the R5 canonical, the R5
`sushi-config` lists it under the `special-url` parameter; otherwise the IG Publisher reports a URL mismatch.
**When you add an extension**, insert the RuleSet and add its URL to `special-url`.
Profiles, value sets and the other artefacts keep the canonical of their version (`…/readi-r5/…` in R5).

### Jekyll expressions in a `.liquid.` page

Pages are rendered twice by Liquid: by the preprocessing, then by Jekyll in the IG Publisher. The
preprocessing does not know the Jekyll variables (`site.data.*`) and include tags, and would resolve them to
an empty string or fail. Wrap them in `{% raw %}…{% endraw %}`, which the preprocessing removes:

```text
{% raw %}{% include cross-version-analysis.xhtml %}{% endraw %}
[validation]({% raw %}{{ site.data.fhir.path }}{% endraw %}validation.html)
```

This applies only to files with `.liquid.` in their name; other pages reach Jekyll unchanged.

## Building locally

Prerequisites: [Node.js](https://nodejs.org/) 20+, [Java](https://adoptium.net/) 17+ and
[Jekyll](https://jekyllrb.com/). SUSHI is run by the IG Publisher; the IG Publisher itself is downloaded on
demand.

```sh
# 1. edit the sources in ig-src/

# 2. generate the FHIR version specific IGs and build them with the IG Publisher
./_preProcessAndCheckAll.sh                  # all versions      (Windows: ./_preProcessAndCheckAll.ps1)
./_preProcessAndCheckAll.sh 4.0.1            # only R4 (or r4)
./_preProcessAndCheckAll.sh 5.0.0 --notx     # only R5, without terminology server (faster)

# 3. open the results: igs/readi-r4/output/index.html, igs/readi-r5/output/index.html (QA: qa.html)

# 4. commit and push: CI checks every version with SUSHI and publishes it to readi-r4 / readi-r5
git push
```

| Script (`.sh` and `.ps1`) | Description |
|---|---|
| `_preProcessAndCheckAll [4.0.1\|5.0.0] [options]` | Preprocessing plus a full IG Publisher build. The usual entry point. Options: `--notx`, `--tx <url>`, `--nosushi`, `--jekyll` (only re-run Jekyll on the last build), `--preprocess-only`, `--no-update-check`. |
| `_preprocessMultiVersion [4.0.1\|5.0.0]` | Preprocessing only (generates `igs/readi-<rx>`). |
| `_updateBuildTools [publisher]` | Downloads the latest IG Publisher. Rarely needed: the build updates it by itself. |

The scripts only call the Node.js implementation in `scripts/multiversion/`, which can also be used
directly: `npm run preprocess -- r4`, `npm run build -- r5 --notx`, or through `make` (`make build V=r5`,
`make help`). The first run installs `liquidjs` (`npm ci`).

**IG Publisher:** taken from, in this order, `igs/readi-<rx>/input-cache/publisher.jar`,
`igs/publisher.jar`, and the central location `~/.fhir/tools/publisher/publisher.jar`
(`$FHIR_PUBLISHER_HOME`), shared by every IG on the machine as for the HL7 build scripts. The central copy
is downloaded when missing and replaced when a newer release exists (checked at every build, skipped when
offline or with `--no-update-check`); the other two are deliberate overrides, only reported when outdated.

**Terminology server:** `https://tx.fhir.org` when reachable (checked over HTTPS, not ping), otherwise the
build runs with `-tx n/a` and warns that terminology content will not publish correctly.

**Quick checks without the IG Publisher:**

```sh
./_preprocessMultiVersion.sh && npx fsh-sushi@3.21.0 igs/readi-r4 && npx fsh-sushi@3.21.0 igs/readi-r5
```

## Continuous integration

| Workflow | When | What |
|---|---|---|
| `deploy-igs.yml` | every push touching `ig-src/`, `context-*.json`, `scripts/multiversion/`, `package*.json`; manual | Preprocesses and compiles every enabled version with SUSHI; only if all succeed, copies `igs/readi-<rx>` to `hl7-eu/readi-<rx>`, **into the branch with the same name** as the branch pushed here. The auto-builder then builds it (`https://build.fhir.org/ig/hl7-eu/readi-<rx>/branches/<branch>/` for branches other than `master`). |
| `validate-examples.yml` | daily at 05:00 UTC if something was pushed; manual | Validates `examples/r4` and `examples/r5` against the READI profiles of the version. See [examples/README.md](examples/README.md). |
| `docker-publish.yml` | push to `master` touching the IG sources | Builds the validation API image (R4). |

Deployment needs the repository secret `DEPLOY_TOKEN`: a fine-grained token with *Contents: read and
write* on `hl7-eu/readi-r4` and `hl7-eu/readi-r5`. The target repositories need the FHIR auto-builder
webhook (`https://us-central1-fhir-org-starter-project.cloudfunctions.net/ig-commit-trigger`, push events).
Branches deleted here are not deleted in the target repositories: remove them there by hand.

## Adding or changing a FHIR version

1. Add `context-<Rx>.json` (copy an existing one and adapt the values).
2. Add the version to `VERSIONS` in `scripts/multiversion/preprocess.mjs`; only versions with
   `enabled: true` are built by default and deployed by CI.
3. Make `ig-src/` produce a correct IG for it (`.liquid.` / `.r<x>.` files), and check it with
   `./_preProcessAndCheckAll.sh <version>`.
4. Create the target repository `hl7-eu/readi-<rx>`, give `DEPLOY_TOKEN` access to it and add the
   auto-builder webhook.
5. Add the version to the matrix of `validate-examples.yml`, with `examples/<rx>/`,
   `scripts/validation/baseline-<rx>.json` and `suppressions-<rx>.txt`.

## Differences from hl7-eu/base-multi-versions

| | base-multi-versions | readi |
|---|---|---|
| Source repository | separate (`base-multi-versions`; IGs in `base`, `base-r5`) | `readi` itself (IGs in `readi-r4`, `readi-r5`) |
| Preprocessing and build logic | bash scripts with PowerShell equivalents | one Node.js implementation (`scripts/multiversion/`); the `.sh`/`.ps1` scripts only call it |
| Version-only files | `.liquid.` with `{% if %}` around the whole file | also `.r4.` / `.r5.` file names |
| HL7 `_build.sh` / `_build.bat` | kept in `ig-src/`, copied to the IG repositories | not used: the IG Publisher refuses IG repositories with scripts; `build.mjs` calls the publisher directly |
| `_updateBuildTools scripts` | downloads `_build.*` | no such option (see above) |
| CI check before deployment | full IG Publisher build of every version | SUSHI on every version; the full build is done by the auto-builder |
