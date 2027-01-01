# quality-gate

A Claude Code plugin for checking a small Express API. It reviews the code and audits test
coverage in parallel, then writes tests for what those two steps found.

## Install

```
/plugin marketplace add sachinramsuran/claude-multi-agent-workflow
/plugin install quality-gate@sachin-quality
```

To try it from a clone instead: `cd course-api && npm install && claude --plugin-dir ..`

## Use

```
/quality-gate:review            # server.js, routes/ and db/ in course-api/
/quality-gate:review course-api/routes/users.js
```

## Contents

| Part | Name | Purpose |
|---|---|---|
| Command | `/quality-gate:review` | Runs the workflow |
| Agent | `code-reviewer` | Read-only bug and validation review |
| Agent | `coverage-auditor` | Read-only list of untested cases |
| Agent | `test-writer` | Writes and runs tests under `tests/` |
| Skill | `api-conventions` | Route, error and test conventions |
| Hook | `PostToolUse` | Runs ESLint on each edited JavaScript file, if the project has ESLint installed |

The hook needs Node.js on the PATH.
