#!/usr/bin/env bash
# PostToolUse hook: lint a JS file right after Claude edits it.
# Reads the hook JSON from stdin, extracts tool_input.file_path.
input="$(cat)"
file="$(printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).tool_input.file_path||"")}catch(e){console.log("")}})')"

case "$file" in
  *.js) ;;
  *) exit 0 ;;
esac

dir="$(dirname "$file")"
while [ "$dir" != "/" ] && [ ! -f "$dir/eslint.config.js" ]; do dir="$(dirname "$dir")"; done
[ -f "$dir/eslint.config.js" ] || exit 0

cd "$dir" && npx --no-install eslint "$file" >&2 || exit 2
