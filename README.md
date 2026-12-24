# api-quality

A Claude Code plugin and marketplace bundle for reviewing, fixing, and linting Express APIs (tested against `course-api/`).

## Contents

- `.claude-plugin/plugin.json` & `.claude-plugin/marketplace.json` — plugin manifest and marketplace catalog
- `agents/code-reviewer.md` — read-only reviewer subagent
- `agents/test-fixer.md` — subagent for applying fixes and running verification
- `commands/audit.md` — multi-agent `/audit` workflow command
- `skills/express-api-conventions/SKILL.md` — API design and validation conventions
- `hooks/hooks.json` + `scripts/lint-check.sh` — post-edit lint check via `${CLAUDE_PLUGIN_ROOT}`

## Local Testing

```bash
cd course-api && npm install && cd ..
claude --plugin-dir .
