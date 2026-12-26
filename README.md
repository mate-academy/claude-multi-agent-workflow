# api-quality

A Claude Code plugin that checks an Express API and writes the tests it is missing.

One command, `/api-quality:harden-api`, sends two read-only agents to look at your routes at the same time. When both are back, a third agent writes the missing tests. Then the suite and the linter run, and you get one report: bugs found, tests added, and what is on hold.

It does not fix the bugs it finds. It shows them and asks.

## Install

```
/plugin marketplace add thedripagency/claude-multi-agent-workflow
/plugin install api-quality@course-api-tools
```

Run `/reload-plugins` or open a new session to load it. To remove it: `/plugin uninstall api-quality@course-api-tools`.

## Use

Open Claude Code in the folder that has the API's `package.json`, then:

```
/api-quality:harden-api                  every file in routes/
/api-quality:harden-api routes/users.js  one file
```

## What is inside

| Piece | Name | What it does |
|---|---|---|
| Command | `/api-quality:harden-api` | Runs the whole workflow |
| Agent | `api-quality:route-reviewer` | Finds bugs in validation, status codes and error handling. Read-only, Sonnet |
| Agent | `api-quality:coverage-scout` | Lists the responses no test covers. Read-only, Haiku |
| Agent | `api-quality:test-writer` | Writes the missing tests. Edits test files, no shell, Sonnet |
| Skill | `api-quality:express-route-tests` | How to write a route test that can fail. Loaded into `test-writer` |
| Hook | `PostToolUse` on `Edit` and `Write` | Runs ESLint on the JavaScript file that just changed |

## What it needs

- Node.js
- An Express project with its routes in `routes/`, and `npm test` and `npm run lint` scripts
- ESLint installed in the project. Without it, the hook says so and lets the edit through

## Work on the plugin

```
cd course-api && npm install
claude --plugin-dir ..
```

`course-api/` is the API the plugin was tested against. Use `/reload-plugins` after an edit. The reasons behind the design are in [NOTES.md](NOTES.md).
