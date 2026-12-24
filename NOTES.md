# Notes

## What it does & how to install

`api-quality` packages a read-only code reviewer (`code-reviewer`), an edit/test subagent (`test-fixer`), the `/audit` workflow command, API conventions skill, and a lint hook referencing `${CLAUDE_PLUGIN_ROOT}/scripts/lint-check.sh`. Install locally with `claude --plugin-dir .`, or from the marketplace using `/plugin marketplace add NosaliukO/claude-multi-agent-workflow` and `/plugin install api-quality@api-quality-marketplace`.

## Scoping decision

`code-reviewer` is restricted to `Read`, `Grep`, and `Glob` on `sonnet` so review passes cannot accidentally mutate code or run shell commands, while `test-fixer` gets `Edit`, `Write`, and `Bash` on `sonnet` to apply targeted fixes and verify `course-api/`.

## Orchestration decision

`/audit` runs code review and baseline inspection in parallel because both are read-only and independent, then runs `test-fixer` sequentially after those results arrive so fixes only target confirmed issues and re-verify the actual failure set.
