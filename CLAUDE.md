# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this repository is

The **HL7 Europe FHIR Implementation Guide (IG) for the IHI READI project** — *Building an Inclusive
Clinical Studies Ecosystem to Drive Health Equity in Europe*.

- **FHIR versions, generated from the same sources:**
  - R4 (4.0.1): canonical `http://hl7.eu/fhir/ig/readi`, package `hl7.eu.fhir.readi`, repo `hl7-eu/readi-r4`,
    CI build https://build.fhir.org/ig/hl7-eu/readi-r4
  - R5 (5.0.0): canonical `http://hl7.eu/fhir/ig/readi-r5`, package `hl7.eu.fhir.readi-r5`, repo `hl7-eu/readi-r5`,
    CI build https://build.fhir.org/ig/hl7-eu/readi-r5
- GitHub org: `hl7-eu`. **This repository (`readi`) holds the multi-version sources**; it is not itself an IG.
  How to use it: **`MULTI-VERSION.md`** (summary under *Multi-version layout* below).
- Status: draft, version 0.1.0, FMM 0 on all artefacts.
- Authored in **FSH** (FHIR Shorthand), compiled with **SUSHI**, published with the **HL7 IG Publisher**.

### Project context

1. **READI data export in FHIR.** READI needs to export clinical-study data (studies, eligibility
   criteria, cohorts, endpoints, sites) in FHIR. This IG defines the profiles and the extensions needed
   for that. Because the data model is richer than R4, many elements are *pre-adopted* from R5/R6 via
   extensions.
2. **Extensions need an IG.** Extensions used by the profiles must be defined in, or imported from, an IG.
   Local extensions live in this repo (`ig-src/input/fsh/extensions/`); external ones are imported as package
   dependencies (see below). **More IGs are expected to be added here as dependencies** — when that
   happens, update `ig-src/sushi-config.liquid.yaml` (`dependencies`, per FHIR version),
   `.github/workflows/validate-examples.yml` (`extra_igs` in the matrix), the `Makefile` (`EXTRA_IGS`),
   `ig-src/input/pagecontent/dependencies.md`, and add aliases in `ig-src/input/fsh/aliases.fsh`.
3. **Collaboration with CDISC: USDM → FHIR.** In parallel, the project transforms **CDISC USDM** (Unified
   Study Definitions Model) into FHIR. The mapping is documented on the page *USDM to FHIR Mapping* and
   drives the `^requirements` of the profile elements (format `USDM: <Class>.<attribute>`).
   <!-- TODO: add further notes about the CDISC collaboration here (contacts, USDM version, decisions). -->

## Repository layout

| Path                                         | Purpose                                                                                                                                                                                 |
|----------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `ig-src/sushi-config.liquid.yaml`                   | IG definition (rendered per version): id, canonical, version, dependencies, pages, menu, parameters, resources (examples).                                                              |
| `ig-src/ig.liquid.ini`                              | IG Publisher entry point; uses the local template `#ig-template`.                                                                                                                       |
| `ig-src/input/fsh/profiles/`                        | Profiles: `ResearchStudyReadi` and `GroupReadi` (one `.r4.fsh` / `.r5.fsh` file each), `EvidenceVariableReadi` (`.liquid.fsh`), `LocationReadi`, `BundleReadi`.                        |
| `ig-src/input/fsh/extensions/`                      | Local extensions (`group-extensions.liquid.fsh`, `researchStudy-extensions.liquid.fsh`).                                                                                                |
| `ig-src/input/fsh/alias-extensions.r4.fsh`          | R4 only: aliases (`$researchStudy-label-r5`, …) for the R5 cross-version extensions.                                                                                                    |
| `ig-src/input/fsh/aliases.fsh`                      | Other aliases (code systems, etc.).                                                                                                                                                     |
| `ig-src/input/fsh/rulesSet/`                        | Reusable RuleSets, e.g. `SetFmmAndStatusRule(fmm, status)`.                                                                                                                             |
| `ig-src/input/fsh/{examples,models,terminologies}/` | Placeholders (`.gitkeep`) for FSH examples, logical models, terminology.                                                                                                                |
| `ig-src/input/pagecontent/`                         | Narrative pages (Markdown). `usdm2fhir-mapping.md` is the big one (HTML tables).                                                                                                        |
| `ig-src/input/ignoreWarnings.liquid.txt`            | Suppressed IG Publisher QA messages (per version) — each must carry a justifying comment.                                                                                               |
| `ig-src/input/examples/`                            | JSON example included **in the IG build** (listed under `resources:` in `sushi-config.liquid.yaml`); `Bundle-readi-sample-1-r4.r4.json` is R4 only.                                     |
| `examples/r4/`, `examples/r5/`               | Test instances for the **daily validation workflow only** — *not* read by the IG Publisher. See `examples/README.md`.                                                                   |
| `scripts/validation/`                        | `report.py` compares validator output with `baseline-<rx>.json` (minus `suppressions-<rx>.txt`) and writes the Markdown report.                                                       |
| `sources/`                                   | Mapping CSVs and `generate-mapping-page.py`; READI engine samples `READI-sample-N.json` (R4, `update-readi-samples.py`) and their R5 converter `readi-samples-to-r5.py`; FEvIR converter. |
| `reviews/usdm2fhir-mapping-issues.md`        | Open issues found while mapping (elements with no R4/R5 equivalent, choices to confirm).                                                                                                |
| `ig-src/ig-template/`                               | Local IG template giving the IG the look of https://ihi-readi.org/ (based on `fhir.base.template`).                                                                                     |
| `context-R4.json`, `context-R5.json`         | LiquidJS variables per FHIR version (`isR4`, `isR5`, `fhirVersion`, `R4`/`R5` line markers, `repo`, …).                                                                                 |
| `scripts/multiversion/`                      | `preprocess.mjs` (ig-src/ → igs/readi-<rx>/; `VERSIONS` lists the enabled versions) and `build.mjs` (preprocess + IG Publisher, publisher update, tx check).                            |
| `_preProcessAndCheckAll`, `_preprocessMultiVersion`, `_updateBuildTools` (`.sh`/`.ps1`) | Build scripts with the same usage as in `hl7-eu/base-multi-versions`; thin wrappers around `scripts/multiversion/`.                          |
| `package.json`                               | `npm run preprocess` / `npm run build`; pins liquidjs.                                                                                                                                   |
| `.github/workflows/deploy-igs.yml`           | On push: preprocess, SUSHI check, then push `igs/readi-<rx>/` to `hl7-eu/readi-<rx>` (same branch name; secret `DEPLOY_TOKEN`).                                                          |
| `Makefile`                                   | Build/validation targets (`make help`, `V=r4` by default); wraps the npm scripts.                                                                                                       |

Generated and git-ignored: `igs/` (the version-specific IGs with their `fsh-generated/`, `output/`, `temp/`,
`input-cache/`, `template/`), `node_modules/`.

### Multi-version layout
Same approach as `hl7-eu/base-multi-versions`, with the IG repositories named `readi-r4` / `readi-r5`:

- **Edit `ig-src/` only.** `npm run preprocess` copies it to `igs/readi-<rx>/`: files with `.liquid.` in the name
  are rendered with the variables of `context-<Rx>.json` (`{% if isR4 %}…{% endif %}`, or line markers
  `{{R4}}`/`{{R5}}`, `{{R4-yaml}}`/`{{R5-yaml}}` for YAML/ini); files with `.r4.` / `.r5.` in the name are copied
  only for that version (for files that differ completely). Jekyll expressions in `.liquid.` pages need
  `{% raw %}…{% endraw %}`.
- `hl7-eu/readi-r4` / `readi-r5` are generated by CI and never edited; their README says so.
- No scripts in `ig-src/` (`.sh`, `.bat`, `.ps1`, jars…): they would land in the generated IG repositories,
  which the IG Publisher refuses. The publisher checks git-tracked files of the IG folder, so `igs/` (ignored)
  is fine locally.
- **Any change to a profile must be made for every version**: shared files once; for `.r4.`/`.r5.` pairs, in
  both files (R4 with the cross-version extensions, R5 with the native elements). Check with
  `./_preprocessMultiVersion.sh` then SUSHI on `igs/readi-r4` **and** `igs/readi-r5`.
- The HL7 `_build.sh` / `_build.bat` / `runJekyll.bat` are not used and must not be committed (git-ignored).
  The root `.sh`/`.ps1` scripts are fine: the root is not an IG and they are not copied to the IG repos.

## How the modelling works

### R5 elements in an R4 IG (the R4 version)
FHIR R4 lacks many elements the data needs. The strategy, in order of preference (in the R5 version the
R5 elements are used natively, and only R6 elements need local extensions):

1. Use the **R4 equivalent** when one exists (e.g. R5 `comparisonGroup` → R4 `arm`,
   `recruitment.eligibility` → `enrollment`, `purposeType` → `primaryPurposeType`).
2. Otherwise use the **R5 cross-version extension** from `hl7.fhir.uv.xver-r5.r4#0.1.0`
   (URL pattern `http://hl7.org/fhir/5.0/StructureDefinition/extension-<Resource>.<element>`), aliased in
   `alias-extensions.r4.fsh` and added to the profile with `extension contains`.
3. Otherwise define a **local extension** in `ig-src/input/fsh/extensions/` (e.g. `GroupCombinationMethod`
   pre-adopts R6 `Group.combinationMethod`; `GroupDescription` pre-adopts R5 `Group.description`).

Every local extension/profile uses `* insert SetFmmAndStatusRule (0, draft)`.

Local extensions have the same URL in R4 and R5 (`http://hl7.eu/fhir/ig/readi/StructureDefinition/<id>`):
each one uses `* insert ReadiExtensionUrl(<id>)`, and in R5 the URL must also be listed under
`special-url` in `ig-src/sushi-config.liquid.yaml` (else the IG Publisher reports a URL mismatch).

### Traceability to USDM
Elements are annotated with `^requirements = "USDM: <Class>.<attribute>"`. Keep this in sync with
`usdm2fhir-mapping.md`. Rows that could not be mapped are listed as comments at the end of each profile
and in `reviews/usdm2fhir-mapping-issues.md`.

### Profiles
- `ResearchStudyReadi` — the study. Eligibility → `enrollment` in R4 / `recruitment.eligibility` in R5
  (Reference to `GroupReadi`); sites → `site` (Reference to `LocationReadi`); arms → `arm` (R4) /
  `comparisonGroup` (R5); in R4 many R5 elements through extensions.
- `GroupReadi` — both the overall eligibility group and per-criterion/cohort groups (one profile, with
  extension rules per slice).
- `EvidenceVariableReadi` — endpoints (referenced from `outcomeMeasure`: extension in R4, element in R5).
- `LocationReadi` — trial sites.
- `BundleReadi` — `collection` Bundle sliced by resource type: 1 ResearchStudy, 0..* Group,
  EvidenceVariable, Location, Practitioner, PractitionerRole.

### The USDM mapping page
`ig-src/input/pagecontent/usdm2fhir-mapping.md` is **generated from the CSVs**
`sources/USDM2FHIR_r4.csv`, `_r5.csv`, `_r6.csv` with `python3 sources/generate-mapping-page.py` (rules in
`sources/regenerate-mapping-prompt.md`). Do not hand-edit the tables; change the CSVs or the generator and
regenerate. Cells with `to-be-specified` are yellow, or light green when the JSONata returns a hardcoded value. Headings on the page start at `###` (the template renders
the page title as `h2`).

## Common commands

```bash
# Generate igs/readi-r4 and igs/readi-r5 and compile FSH only (fast feedback; SUSHI version used in CI)
./_preprocessMultiVersion.sh && npx --yes fsh-sushi@3.21.0 igs/readi-r4 && npx --yes fsh-sushi@3.21.0 igs/readi-r5

# Full IG build (needs Java, Jekyll): preprocess + IG Publisher (~/.fhir/tools/publisher/publisher.jar)
./_preProcessAndCheckAll.sh [4.0.1|5.0.0] [--notx]     # Windows: .ps1; or: npm run build -- r4 --notx

# Regenerate the R4 sample from the FEvIR source
python sources/fevir-sample-to-r4.py sources/READI-sample-1.json ig-src/input/examples/Bundle-readi-sample-1-r4.r4.json

# Refresh the READI engine samples (R4, sources/) and their R5 versions (examples/r5/readi-engine/)
python sources/update-readi-samples.py && python sources/readi-samples-to-r5.py
```

After changing `.fsh` files always run SUSHI and fix errors/warnings before finishing. After changing
profiles, check that `ig-src/input/examples/` and `examples/` still validate.

## Examples and CI validation

Two example locations, deliberately separate:

- `ig-src/input/examples/` — published in the IG (declared in `sushi-config.liquid.yaml` → `resources`).
  Currently only R4: `Bundle-readi-sample-1-r4.r4.json` (study NCT01444456 / eAQUA), also copied in
  `examples/r4/`. The R5 IG has no published example yet.
- `examples/r4/`, `examples/r5/` — non-regression tests. `.github/workflows/validate-examples.yml` runs
  **daily at 05:00 UTC** (only if there was a new commit) and on manual dispatch, one job per version:
  preprocess → SUSHI on `igs/readi-<rx>` → HL7 FHIR Java validator → `scripts/validation/report.py` vs
  `scripts/validation/baseline-<rx>.json`.
  - New errors not in the baseline fail the run; new warnings are only reported.
  - Files under an `invalid/` folder are negative tests and **must** produce an error.
  - To accept new results: run the workflow with `update_baseline`, download `baseline-<rx>.json` from the
    artifacts and commit it to `scripts/validation/`.
  - Examples should declare their profile in `meta.profile`.

## Conventions and gotchas

- Language of the repo: **English** (code, comments, docs).
- Keep versions pinned in the workflow (`VALIDATOR_VERSION`, `SUSHI_VERSION`); bump deliberately and
  refresh the baseline.
- New pages: add the `.md` in `ig-src/input/pagecontent/` **and** register it in `ig-src/sushi-config.liquid.yaml`
  (`pages:` and, if needed, `menu:`). Jekyll tags in a `.liquid.` page need `{% raw %}…{% endraw %}`.
- `ignoreWarnings.liquid.txt` entries need a justification comment. Known one: duplicate `metadata` anchor ids
  from the Group renderer when a Bundle holds several Groups.
- The IG is a draft: pages carry a `stu-note` warning; keep status `draft` / FMM 0 until agreed otherwise.
- Do not commit generated folders (`igs/`, `node_modules/`).
- Commit/PR flow: work on a branch, open a PR to `master` (the repo uses PRs, e.g. the validation workflow
  came through PR #1).
