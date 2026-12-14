# READI test examples

FHIR instances (`.json` / `.xml`) used for the daily non-regression validation
([.github/workflows/validate-examples.yml](../.github/workflows/validate-examples.yml)), one folder
per FHIR version:

| Folder | Validated against | Baseline / suppressions |
|---|---|---|
| `r4/` | FHIR 4.0.1 + READI R4 profiles (`igs/readi-r4`) | `scripts/validation/baseline-r4.json`, `suppressions-r4.txt` |
| `r5/` | FHIR 5.0.0 + READI R5 profiles (`igs/readi-r5`) | `scripts/validation/baseline-r5.json`, `suppressions-r5.txt` |

They are **not** part of the IG build: the IG Publisher does not read this folder.

`r5/readi-engine/` holds the R5 versions of the READI engine samples. Do not edit them by hand:
they are written by [sources/readi-samples-to-r5.py](../sources/readi-samples-to-r5.py) from the
R4 samples in `sources/` (refreshed by `sources/update-readi-samples.py`), or with `--fetch` from the R5 Bundles the
READI engine builds itself (`/api/public/clinical_trials/external/<id>/fhir?fhir_version=r5`).

## Conventions

- Put examples in any sub-folder of `r4/` or `r5/`, e.g. `examples/r4/studies/…`.
- Every instance should declare the READI profile it claims in `meta.profile`.
- Examples under a folder named `invalid/` (at any depth) are **negative tests**:
  they must produce at least one error. The run fails if one of them becomes valid.
- All other examples are **positive tests**.

## How the check works

Every day at 05:00 UTC, if something was pushed since the last run, GitHub Actions:

1. for each FHIR version (one job each), generates the IG of that version from `ig-src/`
   (`npm run preprocess -- r4`) and runs SUSHI on it (`igs/readi-r4/fsh-generated/resources`);
2. validates every file of the version's folder with the HL7 FHIR Java validator;
3. compares the issues with the version's baseline (`scripts/validation/baseline-r4.json`)
   and writes a report to the run summary (and the `validation-report-r4-*` artifact,
   together with the validator's HTML output).

The run **fails** (and GitHub notifies by e-mail) when an error appears that is not
in the baseline, or when a negative example stops failing. New warnings are
reported but do not fail the run.

Issues are matched on severity + validator message id + FHIRPath location, so a
rewording of a message by a newer validator is not counted as a regression.

## Validator version

The workflow always downloads the latest validator release (`VALIDATOR_VERSION: "latest"`
in the workflow; set a release number there to pin it). The baseline records the
validator version it was made with: when a run uses a different one, the report says
so, because new or fixed issues may then come from the validator and not from the IG.
Refresh the baseline once those changes are understood.

## Suppressing warnings

Warnings and information messages that are known and not worth tracking can be listed
in `scripts/validation/suppressions-r4.txt` / `suppressions-r5.txt`, by
message id (shown between brackets in the report) or by a regex on the message text,
optionally restricted to some files. Suppressed messages are only counted in the report.
Errors cannot be suppressed: accept them in the baseline instead.

## Accepting the current results (refreshing the baseline)

After adding examples, or once a change in the results is understood and accepted:

1. Actions → *Validate examples* → *Run workflow* with **update_baseline** ticked;
2. download `baseline-r4.json` / `baseline-r5.json` from the run's artifacts
   (`validation-report-r4-*`, `validation-report-r5-*`);
3. commit it in `scripts/validation/`.

You can run the workflow manually at any time (Actions → *Validate examples* →
*Run workflow*).
