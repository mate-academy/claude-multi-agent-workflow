#!/usr/bin/env bash
# PostToolUse hook: after a route file is written/edited, lint it immediately.
set -euo pipefail

input="$(cat)"
file_path="$(node -e '
let d = "";
process.stdin.on("data", c => d += c);
process.stdin.on("end", () => {
  try {
    const j = JSON.parse(d);
    process.stdout.write((j.tool_input && j.tool_input.file_path) || "");
  } catch (e) {}
});
' <<< "$input")"

[[ "$file_path" == *"/routes/"*.js ]] || exit 0

dir="$(dirname "$file_path")"
proj_dir="$dir"
while [[ "$proj_dir" != "/" && ! -f "$proj_dir/package.json" ]]; do
  proj_dir="$(dirname "$proj_dir")"
done
[[ -f "$proj_dir/package.json" ]] || exit 0

if ! (cd "$proj_dir" && npx --no-install eslint "$file_path" 2>&1); then
  echo "lint-route hook: eslint found issues in $file_path — fix them before moving on." >&2
  exit 2
fi
