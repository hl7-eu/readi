#!/bin/bash
# Downloads the latest IG Publisher to ~/.fhir/tools/publisher (or $FHIR_PUBLISHER_HOME), the central
# location shared by all IGs on this machine.
#
#   ./_updateBuildTools.sh             -> update publisher.jar
#   ./_updateBuildTools.sh publisher   -> the same (as in hl7-eu/base-multi-versions)
#
# Unlike base-multi-versions there is no "scripts" option: the HL7 _build.sh / _build.bat scripts are
# not used here, because ig-src/ is copied to the generated IG repositories, and the IG Publisher
# refuses IG repositories that contain scripts. _preProcessAndCheckAll.sh updates the publisher by
# itself when it is outdated, so this script is rarely needed. See MULTI-VERSION.md.
set -e
cd "$(dirname "$0")"
case "${1:-publisher}" in
    publisher|all) ;;
    *) echo "Usage: $0 [publisher]"; exit 1 ;;
esac
node scripts/multiversion/build.mjs --update-publisher
