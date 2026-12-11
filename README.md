# IHI READI Project
Building an Inclusive Clinical Studies Ecosystem to Drive Health Equity in Europe

Sources of the HL7 Europe FHIR Implementation Guide for the IHI READI project, for several FHIR versions.

| FHIR version | Generated repository | CI build |
|---|---|---|
| R4 (4.0.1) | [hl7-eu/readi-r4](https://github.com/hl7-eu/readi-r4) | https://build.fhir.org/ig/hl7-eu/readi-r4 |
| R5 (5.0.0) | [hl7-eu/readi-r5](https://github.com/hl7-eu/readi-r5) | *not generated yet* |

## How it works

```text
ig-src/ + context-R4.json  --preprocess-->  igs/readi-r4/  --CI-->  github.com/hl7-eu/readi-r4  --auto-builder-->  build.fhir.org
ig-src/ + context-R5.json  --preprocess-->  igs/readi-r5/  --CI-->  github.com/hl7-eu/readi-r5
```

- **Edit `ig-src/` only.** `igs/` is generated (git-ignored) and the `readi-r4` / `readi-r5` repositories
  are overwritten by CI on every push: issues and pull requests belong here.
- Preprocessing (`scripts/multiversion/preprocess.mjs`) copies `ig-src/` to `igs/readi-<rx>/`:
  - files with `.liquid.` in their name are rendered with [LiquidJS](https://liquidjs.com/) using the
    variables of `context-<Rx>.json`, and written without `.liquid.`;
  - files with `.r4.` or `.r5.` in their name are copied only for that version, without the tag
    (useful when a whole file differs, e.g. `researchStudy-readi.r4.fsh` / `researchStudy-readi.r5.fsh`);
  - everything else is copied unchanged.
- The versions built by default and by CI are the ones enabled in `VERSIONS` in `preprocess.mjs`
  (currently R4 only).

### Version-specific content in a `.liquid.` file

```text
{% if isR4 %}
* extension[label].extension[value].valueString = "eAQUA"
{% endif %}
{% if isR5 %}
* label.value = "eAQUA"
{% endif %}
```

or, keeping line numbers, with the line markers `{{R4}}` / `{{R5}}` (they comment the line out in the other
version; `{{R4-yaml}}` / `{{R5-yaml}}` do the same with `#` in YAML and `ig.ini`):

```text
{{R4}}* extension[label].extension[value].valueString = "eAQUA"
{{R5}}* label.value = "eAQUA"
```

Jekyll expressions in a `.liquid.` page must be wrapped in `{% raw %}…{% endraw %}`, otherwise the
preprocessing resolves them to an empty string. Other variables: `isR4`, `isR5`, `fhirVersion`,
`r-code` (`r4`), `R-code` (`R4`), `ig-suffix` (`""` / `-r5`), `repo` (`readi-r4`).

## Building locally

Requires Node.js 20+, Java 17+ and Jekyll; SUSHI is run by the IG Publisher.

```sh
npm ci                                  # once: installs liquidjs
npm run preprocess                      # generate igs/readi-r4 (or: npm run preprocess -- r4 r5)
npm run build                           # preprocess + IG Publisher build -> igs/readi-r4/output/index.html
npm run build -- r4 --notx              # options: --notx --nosushi --jekyll --preprocess-only --update-publisher
```

The IG Publisher is taken from `~/.fhir/tools/publisher/publisher.jar` (or `$FHIR_PUBLISHER_HOME`) and
downloaded there when missing. With `make`: `make build`, `make sushi`, `make validate` (`make help`).

## Other content

| Path | Purpose |
|---|---|
| `examples/` | Non-regression test instances, validated daily (`.github/workflows/validate-examples.yml`). |
| `scripts/validation/` | Validation report script and baseline. |
| `sources/` | Mapping sheet and CSVs, page generator, FEvIR sample converter. |
| `reviews/` | Open issues found while mapping. |
| `docker/validator/` | FHIR validation API image for the READI profiles. |
| `.github/workflows/deploy-igs.yml` | Generates the IGs and pushes them to `readi-r4` / `readi-r5` (needs the `DEPLOY_TOKEN` secret). |
