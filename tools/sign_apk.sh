#!/usr/bin/env bash
# Align and sign the release APK with key rotation (used by .github/workflows/build.yml).
#   in:  app/build/outputs/apk/release/app-release-unsigned.apk
#   out: ENT-Atlas.apk
# Needs: OLDKS, NEWKS (keystore files), SIGNING_PASSWORD, NEW_SIGNING_PASSWORD, LINEAGE, ANDROID_HOME.
# The old key hands over to the new one through the lineage, so phones accept the update and (Android 9+)
# refuse anything later signed with the old key alone.
set -euo pipefail
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
"$BT/zipalign" -p -f 4 app/build/outputs/apk/release/app-release-unsigned.apk aligned.apk
"$BT/apksigner" sign --ks "$OLDKS" --ks-key-alias entatlas --ks-pass env:SIGNING_PASSWORD \
  --next-signer --ks "$NEWKS" --ks-key-alias entcompanion --ks-pass env:NEW_SIGNING_PASSWORD \
  --lineage "$LINEAGE" --rotation-min-sdk-version 28 --out ENT-Atlas.apk aligned.apk
rm -f aligned.apk ENT-Atlas.apk.idsig   # .idsig: an optional v4 side file the app does not use
"$BT/apksigner" verify --print-certs ENT-Atlas.apk | grep -E "Signer|certificate SHA-256" || true
"$BT/apksigner" lineage --in ENT-Atlas.apk --print-certs | grep -q "Signer #2" || { echo "::error::the APK has no key hand-over"; exit 1; }
"$BT/apksigner" verify --verbose ENT-Atlas.apk | grep -E "Verifies|scheme"
ls -l ENT-Atlas.apk
