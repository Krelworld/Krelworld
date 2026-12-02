#!/usr/bin/env bash
# Run prep_prop.py on each "<key> <height m> <faces>" line from stdin (retried, in case Blender falls over).
#   prep_props.sh <raw dir with <key>.glb> <out dir>  < list   (each line: key height faces [more prep_prop.py options])
RAW=$1; OUT=$2; mkdir -p "$OUT"
P="$(dirname "$0")/prep_prop.py"
while read -r k h f extra; do
  [ -z "$k" ] && continue
  for try in 1 2 3 4; do
    if /opt/blender-venv/bin/python3 "$P" -- "$RAW/$k.glb" "$OUT/$k.glb" --height "$h" --faces "$f" $extra > "$OUT/$k.log" 2>&1; then
      echo "$k $(grep PROP "$OUT/$k.log")"; break
    fi
    [ $try = 4 ] && echo "$k FAILED"
  done
done
