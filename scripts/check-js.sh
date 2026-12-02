#!/usr/bin/env bash
set -euo pipefail

FILE_PATH="${CLAUDE_TOOL_INPUT_FILE_PATH:-${1:-}}"
if [[ -n "$FILE_PATH" && "$FILE_PATH" == *.js && -f "$FILE_PATH" ]]; then
  node --check "$FILE_PATH"
fi