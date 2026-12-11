# Downloads the latest IG Publisher to ~/.fhir/tools/publisher (or $env:FHIR_PUBLISHER_HOME), the
# central location shared by all IGs on this machine.
#
#   ./_updateBuildTools.ps1             -> update publisher.jar
#   ./_updateBuildTools.ps1 publisher   -> the same (as in hl7-eu/base-multi-versions)
#
# Unlike base-multi-versions there is no "scripts" option: the HL7 _build.sh / _build.bat scripts are
# not used here, because ig-src/ is copied to the generated IG repositories, and the IG Publisher
# refuses IG repositories that contain scripts. _preProcessAndCheckAll.ps1 updates the publisher by
# itself when it is outdated, so this script is rarely needed. See MULTI-VERSION.md.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$what = if ($args.Count) { $args[0] } else { 'publisher' }
if ($what -notin @('publisher', 'all')) { Write-Host "Usage: ./_updateBuildTools.ps1 [publisher]"; exit 1 }
node scripts/multiversion/build.mjs --update-publisher
exit $LASTEXITCODE
