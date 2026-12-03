# code-quality

A Claude Code plugin for a multi-agent code quality workflow: review, tests, and formatting checks.

## Install

In Claude Code:

```
/plugin marketplace add heshanviraj/claude-multi-agent-workflow
/plugin install code-quality@heshanviraj-plugins
```

Then run `/reload-plugins` or start a new session.

## Workflow command

```
/code-quality:check [files or folder]
```

With no argument, it checks your uncommitted changes, or the main source files if there are none.

1. **In parallel:** two `code-reviewer` subagents review the same files, one for behaviour and one for docs and conventions.
2. **Then, once both finish:** their findings are merged and passed to `test-writer`, which writes and runs tests for them.
3. You get one summary. Source code is never fixed for you, so tests that expose a bug are left failing.

## Subagents

| Agent | Use it to | Tools | Model |
|---|---|---|---|
| `code-quality:code-reviewer` | Find bugs and broken conventions. Never changes files. | Read, Grep, Glob | opus |
| `code-quality:test-writer` | Write missing tests and run them. Told to edit test files only. | Read, Grep, Glob, Edit, Write, Bash | sonnet |

## Skill

`code-quality:fix-findings` fixes what a review or failing test exposed: reproduce the bug, make the smallest fix, then rerun the suite, without weakening tests. Claude picks it up when you ask to fix findings, or you can run `/code-quality:fix-findings`.

## Hook

After Claude edits a JavaScript or TypeScript file, the hook lints that file with the project's own ESLint and sends any errors back to Claude to fix. It reports errors only, not warnings, and never changes files itself. It does nothing if the project has no ESLint config or ESLint isn't installed. It needs `node` on your PATH.

## Layout

```
.claude-plugin/
  plugin.json       Plugin manifest (name, version)
  marketplace.json  Marketplace catalog that lists this plugin
agents/           Subagents, one .md file each
commands/         Slash commands, one .md file each
skills/           Skills, each at <name>/SKILL.md
hooks/            Hook configuration (hooks.json)
scripts/          Script the hook runs
course-api/       Sample Express API to test the plugin against
```

Only manifest files belong in `.claude-plugin/`. Component folders must sit at the repo root, or Claude Code won't find them.

## Try it locally

From the repo root:

```
claude --plugin-dir .
```

Run `/reload-plugins` to pick up edits during a session. Components are namespaced by plugin name, for example `/code-quality:<command>`.

Then try `/code-quality:check course-api/routes/users.js`.

Loaded this way, `course-api/` is inside the plugin's own folder, so Claude Code asks you to approve edits there, even if you have allowed Edit. Use an interactive session: with `claude -p` there is no prompt to answer, so the edits are denied and no tests get written. Projects outside the plugin folder aren't affected.

To check the manifest:

```
claude plugin validate .
```

## Project brief

The course assignment this plugin is built for is in [PROJECT.md](PROJECT.md).
