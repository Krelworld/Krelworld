#!/bin/sh
# Play several scenarios one after another from a frozen copy of the build (so the game can be rebuilt meanwhile).
#   tools/qa/batch.sh rampage bag ronson        (3D; frames in qa-out/<name>-3d; one line each in qa-out/batch.log)
cd "$(dirname "$0")/../.." || exit 1
SNAP="qa-out/_dist-$$"; rm -rf "$SNAP"; mkdir -p qa-out; cp -r dist/stadium "$SNAP"
for s in "$@"; do
  QA_DIST="$SNAP" node tools/qa/session.cjs "tools/qa/scenarios/$s.json" --3d > "qa-out/_$s.log" 2>&1
  echo "$s: exit $? $(tail -1 "qa-out/_$s.log")" >> qa-out/batch.log
done
rm -rf "$SNAP"
