# code-quality plugin

This repo is both a Claude Code plugin (`code-quality`) and the marketplace that offers it (`heshanviraj-plugins`). `course-api/` is a sample Express API for testing the plugin. It is not part of the plugin and has its own `CLAUDE.md`.

## Commands

Run from the repo root:

- `claude plugin validate . --strict`: validate the manifests and components
- `node .github/scripts/validate-plugin.js`: the course check that CI runs on every push
- `claude --plugin-dir .`: load the plugin from source; use `/reload-plugins` after edits

Run both validators after changing any plugin file.

## How the pieces fit

- `commands/check.md` runs two `code-reviewer` agents in parallel, merges their findings, then passes them to `test-writer`. It relies on the report formats defined in `agents/`, so change them together.
- `skills/fix-findings/` takes over after `check`, which never fixes source code itself.
- `hooks/hooks.json` runs `scripts/lint-edited-file.js` after each Edit or Write. Exit code 2 sends lint errors back to Claude; 1 reports a problem with the hook or ESLint without blocking.

`NOTES.md` explains why the agents are scoped and ordered this way.

## Conventions

- Only `plugin.json` and `marketplace.json` go in `.claude-plugin/`. Component folders stay at the repo root.
- Keep the plugin name the same in both manifests. It is also the prefix in every `code-quality:<name>` reference.
- Keep `code-reviewer` limited to `Read, Grep, Glob`. The course check needs at least one read-only agent.
- Write agent `tools` as a comma-separated list on one line, because the course check doesn't parse YAML lists.
- Refer to bundled files through `${CLAUDE_PLUGIN_ROOT}`, never an absolute path.
- Don't hardcode anything about `course-api` in the plugin. It has to work in any project.
- Raise `version` in `plugin.json` when publishing a change, or installed copies may not update.
- Update `README.md` when a component's behaviour changes.

## Testing

- `course-api` has real bugs that make useful test input, such as `PUT /users/:id` accepting an empty name. Don't fix them unless asked.
- Test on a copy of `course-api` outside this repo. With `--plugin-dir .`, edits inside the repo need approval, so they are denied under `claude -p`.
