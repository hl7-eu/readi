# Generates the FHIR version specific IGs (igs/readi-r4, igs/readi-r5) from ig-src/.
#
#   ./_preprocessMultiVersion.ps1           -> every enabled version
#   ./_preprocessMultiVersion.ps1 4.0.1     -> only R4 (also: r4)
#   ./_preprocessMultiVersion.ps1 5.0.0     -> only R5 (also: r5)
#
# Same usage as in hl7-eu/base-multi-versions; the work is done by scripts/multiversion/preprocess.mjs
# (Node.js), shared with the bash version and CI. See MULTI-VERSION.md.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Test-Path 'node_modules/liquidjs')) { npm ci --no-audit --no-fund --silent; if ($LASTEXITCODE) { exit $LASTEXITCODE } }
$versions = @($args | ForEach-Object { switch ($_) { '4.0.1' { 'r4' } '5.0.0' { 'r5' } default { $_ } } })
node scripts/multiversion/preprocess.mjs @versions
exit $LASTEXITCODE
