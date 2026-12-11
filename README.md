# qa-kit

A Claude Code plugin with a code quality workflow for Express APIs. It reviews routes and finds missing tests in parallel, then writes tests for the gaps.

## What it adds

| Component | Name | What it does |
|---|---|---|
| Command | `/qa-kit:quality-check [focus]` | Runs the whole workflow: review and test-gap analysis in parallel, then test writing |
| Subagent | `route-reviewer` | Read-only. Reviews route code for bugs and convention problems |
| Subagent | `test-gap-finder` | Read-only. Maps endpoints to tests and lists missing cases |
| Subagent | `test-writer` | Writes tests for the gaps in `course-api/tests/` and runs `npm test` |
| Skill | `api-test-conventions` | How tests are written in this API |
| Hook | `PreToolUse` on `Bash` | Blocks `rm -rf`, `git push --force` and `git reset --hard` |

## Install

```
/plugin marketplace add Ahavrush
/plugin install qa-kit@qa-kit-marketplace
```

## Use

Run the whole workflow:

```
/qa-kit:quality-check
```

Focus on one area:

```
/qa-kit:quality-check routes/users.js
```

You can also ask for one part, for example "review my routes" (route-reviewer) or "which endpoints have no tests?" (test-gap-finder).

## Local development

From the repository root:

```bash
cd course-api && npm install && cd ..
claude --plugin-dir .
```

After editing plugin files, run `/reload-plugins`.
