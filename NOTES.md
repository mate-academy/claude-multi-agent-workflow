# Notes

## What the plugins do
`IvKoff-workflow` is a marketplace with two plugins.

- **code-quality** reviews a codebase, finds untested behavior and writes the missing tests. A hook formats every file Claude writes.
- **release** checks that a project is ready, bumps its version and writes the changelog. A hook blocks tagging or publishing a version with no changelog entry.

## Install
```
/plugin marketplace add IvanKovalyoff/claude-multi-agent-workflow
/plugin install code-quality@IvKoff-workflow
/plugin install release@IvKoff-workflow
```
Then run `/code-quality:quality-check course-api` or `/release:prepare course-api`. Install the project's dependencies first (`npm install`).

## One scoping decision
`coverage-mapper` gets only Read, Grep and Glob, and runs on Haiku. Matching routes to tests is lookup work with a clear answer, so a small fast model is enough, and it has no reason to run or edit anything. `code-reviewer` has the same tools but runs on Sonnet, because spotting a validation or logic bug takes judgment. Only `test-writer` gets Write, Edit and Bash, since it must create tests and run them. Its instructions limit it to test files; the tool list alone does not enforce that.

## Parallel versus sequential
In `quality-check`, the review and the coverage map read the same code and need nothing from each other, so they run in parallel. `test-writer` needs both results to know what to test, so it waits for them.

`prepare` follows the same rule: the audit and the commit classification are independent. The version bump waits for both, because a blocker must stop the release before any file changes and the bump size comes from the analyst. The changelog waits for the bump, because its heading needs the new version number.

## Layout
```
.claude-plugin/marketplace.json   lists both plugins
iv-koff_marketplace/
  code-quality/                   manifest, agents, commands, skills, hooks, scripts
  release/                        manifest, agents, commands, skills, hooks, scripts
course-api/                       the API to test against
```
Each plugin carries everything it needs, so installing one copies only its own folder. The course check expects a plugin at the repository root, so the root `agents`, `commands`, `skills`, `hooks`, `scripts` and `.claude-plugin/plugin.json` are Git symbolic links into `code-quality/`. On Windows without symlink support they check out as small text files: installing still works, but run the check on Linux or in CI.
