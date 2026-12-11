#!/bin/bash
# Generates the FHIR version specific IGs (igs/readi-r4, igs/readi-r5) from ig-src/.
#
#   ./_preprocessMultiVersion.sh           -> every enabled version
#   ./_preprocessMultiVersion.sh 4.0.1     -> only R4 (also: r4)
#   ./_preprocessMultiVersion.sh 5.0.0     -> only R5 (also: r5)
#
# Same usage as in hl7-eu/base-multi-versions; the work is done by scripts/multiversion/preprocess.mjs
# (Node.js), shared with the PowerShell version and CI. See MULTI-VERSION.md.
set -e
cd "$(dirname "$0")"
[ -d node_modules/liquidjs ] || npm ci --no-audit --no-fund --silent
args=()
for a in "$@"; do
    case "$a" in 4.0.1) args+=(r4) ;; 5.0.0) args+=(r5) ;; *) args+=("$a") ;; esac
done
node scripts/multiversion/preprocess.mjs "${args[@]}"
