# Preprocessing plus a full IG Publisher build of the generated IGs. The usual entry point.
#
#   ./_preProcessAndCheckAll.ps1                 -> every enabled version
#   ./_preProcessAndCheckAll.ps1 4.0.1           -> only R4 (also: r4)
#   ./_preProcessAndCheckAll.ps1 5.0.0 --notx    -> only R5, without terminology server
#
# Other options: --tx <url>, --nosushi, --jekyll, --preprocess-only, --no-update-check.
# publisher.jar is taken from ~/.fhir/tools/publisher (or $env:FHIR_PUBLISHER_HOME), downloaded or
# updated there when missing or outdated. Results: igs/readi-<rx>/output/index.html and qa.html.
#
# Same usage as in hl7-eu/base-multi-versions; the work is done by scripts/multiversion/build.mjs
# (Node.js), shared with the bash version. See MULTI-VERSION.md.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Test-Path 'node_modules/liquidjs')) { npm ci --no-audit --no-fund --silent; if ($LASTEXITCODE) { exit $LASTEXITCODE } }
node scripts/multiversion/build.mjs @args
exit $LASTEXITCODE
