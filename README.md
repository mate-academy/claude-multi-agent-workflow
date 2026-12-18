# code-quality-kit

A Claude Code plugin for code quality. It bundles two scoped subagents, a one-word workflow command, a skill, and a hook. It is built to run against the Express API in `course-api/`.

## What's inside

| Component | Path | Purpose |
|---|---|---|
| Subagent `code-reviewer` | `agents/code-reviewer.md` | Read-only review against the project's `CLAUDE.md` conventions (haiku) |
| Subagent `test-fixer` | `agents/test-fixer.md` | Runs tests and lint, then makes minimal fixes (sonnet) |
| Command `/quality-check` | `commands/quality-check.md` | Parallel review + diagnosis, then dependent fixing |
| Skill `convention-check` | `skills/convention-check/SKILL.md` | Checklist for route and data-access conventions |
| Hook `PostToolUse` on Edit/Write | `hooks/hooks.json` → `hooks/check-syntax.js` | Syntax-checks edited JavaScript files |

## Install

Requires Claude Code and Node.js 20 or later.

From a Claude Code session:

```
/plugin marketplace add shafran-andriy/claude-multi-agent-workflow
/plugin install code-quality-kit@code-quality-kit-marketplace
```

To try it from a local clone without installing:

```
claude --plugin-dir .
```

Use `/reload-plugins` after you edit a component.

## Use it

```
cd course-api && npm install
```

Then, in Claude Code at the repo root:

- `/quality-check` runs the full pass on `course-api/`. Pass a path to narrow it: `/quality-check course-api/routes`.
- Ask for the **convention-check** skill by describing the task, such as "check the routes against our conventions".
- Edits to `.js` files are syntax-checked automatically. A syntax error is reported back to Claude, which fixes it before moving on.

## Requirements of the target project

The reviewer and the skill read `CLAUDE.md` for the rules. The course API's `course-api/CLAUDE.md` defines them. Test and lint commands are taken from the project's `package.json`, so the plugin works with any project that defines `npm test` and `npm run lint`.

## Layout

```
.claude-plugin/   plugin.json, marketplace.json (manifests only)
agents/           subagent definitions
commands/         workflow command
skills/           skill folders, each with SKILL.md
hooks/            hooks.json and the script it calls
course-api/       the Express API the plugin is tested against
```

See `NOTES.md` for the scoping and orchestration decisions. The original assignment brief is kept in `ASSIGNMENT.md`.
