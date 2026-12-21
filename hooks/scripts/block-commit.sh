#!/bin/sh
# Human owns git commit and push. Block those from the agent.

input=$(cat)
command=$input

# Prefer the tool command field when stdin is JSON.
extracted=$(printf '%s' "$input" | python3 -c "
import json, sys
try:
    data = json.load(sys.stdin)
    print(data.get('tool_input', {}).get('command', ''))
except Exception:
    pass
" 2>/dev/null)

if [ -n "$extracted" ]; then
  command=$extracted
fi

case $command in
  *git\ commit*|*git\ push*)
    echo "Git commit and push are human-only. Prepare the change and stop." >&2
    exit 2
    ;;
esac

exit 0
