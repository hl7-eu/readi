# IHI READI Project
Building an Inclusive Clinical Studies Ecosystem to Drive Health Equity in Europe

Sources of the HL7 Europe FHIR Implementation Guide for the IHI READI project, for several FHIR versions.

| FHIR version | Generated repository | CI build |
|---|---|---|
| R4 (4.0.1) | [hl7-eu/readi-r4](https://github.com/hl7-eu/readi-r4) | https://build.fhir.org/ig/hl7-eu/readi-r4 |
| R5 (5.0.0) | [hl7-eu/readi-r5](https://github.com/hl7-eu/readi-r5) | https://build.fhir.org/ig/hl7-eu/readi-r5 |

**Edit `ig-src/` only**: the `readi-r4` / `readi-r5` repositories are generated from it by CI and overwritten
on every push; issues and pull requests belong here.

**How to use this repository — version-specific content, building, CI: see [MULTI-VERSION.md](MULTI-VERSION.md).**

Quick start (Node.js 20+, Java 17+, Jekyll):

```sh
./_preProcessAndCheckAll.sh          # generate and build every FHIR version (Windows: ./_preProcessAndCheckAll.ps1)
./_preProcessAndCheckAll.sh 4.0.1    # only R4
# results: igs/readi-r4/output/index.html, igs/readi-r5/output/index.html
```

## Repository content

| Path | Purpose |
|---|---|
| `ig-src/` | IG sources for every FHIR version (`.liquid.` and `.r4.` / `.r5.` files for the differences). |
| `context-R4.json`, `context-R5.json` | Variables of each FHIR version for the `.liquid.` templates. |
| `_preProcessAndCheckAll`, `_preprocessMultiVersion`, `_updateBuildTools` (`.sh` / `.ps1`) | Build scripts, same usage as in `hl7-eu/base-multi-versions`. |
| `scripts/multiversion/` | Preprocessing and build implementation (Node.js) used by the scripts and CI. |
| `examples/r4/`, `examples/r5/` | Non-regression test instances, validated daily (see [examples/README.md](examples/README.md)). |
| `scripts/validation/` | Validation report script, baselines and suppressions per FHIR version. |
| `sources/` | USDM mapping CSVs and page generator, READI engine samples and their R5 converter, FEvIR converter. |
| `reviews/` | Open issues found while mapping. |
| `docker/validator/` | FHIR validation API image for the READI R4 profiles. |
