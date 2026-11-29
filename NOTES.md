# NOTES - quality-gate

## What it does and how to install it
`quality-gate` is a pre-PR "code quality" pass for Express APIs. `/quality-gate:quality-pass [path]` runs three subagents as a workflow and returns one report: review findings, mismatches between the docs and the code, and the tests added for untested behaviour. It also ships an `api-conventions` skill with the endpoint house rules, and a PostToolUse hook that lints every `.js` file Claude edits.

Install it from this repo, which is also its marketplace:

```
/plugin marketplace add airnovaeurope/claude-multi-agent-workflow
/plugin install quality-gate@airnovaeurope-tools
```

To use it locally without installing, run `claude --plugin-dir .`.

## One scoping decision: what each subagent may touch, and on which model
- **`route-reviewer` and `docs-checker` get only `Read, Grep, Glob`.** Their job is to find problems, not fix them. With no `Edit`, `Write` or `Bash`, a review can't quietly "fix" code, which would mix judging with changing. And because they can't change anything, they are safe to run in parallel.
- **`test-writer` is the only agent with `Edit, Write, Bash`.** It needs to write test files and run `npm test`. Its body limits it further: tests only, never application code. When a new test exposes an app bug, it marks the test `FAILS` and reports it instead of fixing the app.
- **Models.**
  - `docs-checker` runs on **Haiku**. Comparing a markdown table with route handlers is mechanical, and this step runs on every pass.
  - `route-reviewer` and `test-writer` run on **Sonnet**. Spotting a wrong 400/404 order, or writing tests in the existing style, needs real judgement.
  - I don't use Opus. Nothing in this flow is a hard design problem, and the pass is meant to be cheap enough to run before every PR.

## One orchestration decision: what runs in parallel and what waits
- **In parallel:** `route-reviewer` and `docs-checker`. Both are read-only, both read the same code, and neither needs the other's output, so running them together roughly halves the wait.
- **In sequence:** `test-writer` runs only after the reviewer finishes, because its input is the reviewer's `UNTESTED:` list. If it started at the same time, it would have to guess what to test and would duplicate the reviewer's work. When the list is `none`, the step is skipped instead of writing filler tests.
- **The report** waits for all three, because it merges their outputs.

## Testing against `course-api/`
I worked through the workflow's steps on `course-api/` to check that the outputs are useful.

- **Review.**
  - [medium] `PUT /users/:id` (`routes/users.js:41`) checks for a missing body (400) before checking that the user exists (404). An unknown id with an empty body therefore gets a 400. The `api-conventions` skill says to check the 404 first.
  - UNTESTED: `GET /users/:id` success, `POST /users` 400, `PUT /users/:id` 400.
- **Docs check.** All 5 endpoints MATCH and nothing is undocumented.
- **Tests.** I added the three missing tests to `course-api/tests/users.test.js`. `npm test` went from 5/5 to 8/8 passing, and `eslint` is clean.
- **Hook.** For a deliberately broken file (`bar()` undefined), `lint-changed.sh` exits 2 with ESLint's errors. For a clean file it exits 0, and non-JS files are skipped. It finds the nearest ESLint config above the edited file, so it works in any project, and it is referenced only through `${CLAUDE_PLUGIN_ROOT}`.
- **Structure.** `node .github/scripts/validate-plugin.js` passes, and so does `claude plugin validate .`.

## Live verification (2026-11-29, Claude Code 2.1.332, macOS)
1. **`claude plugin validate .`**: pass (`✔ Validation passed`). It lists `commands: quality-gate:quality-pass`, the three `quality-gate:*` agents, the skill and the hook. There is one plugin-directory warning, `No icon (ICON_MISSING)`, which doesn't affect the result.
2. **`claude --plugin-dir . -p "/quality-gate:quality-pass course-api"`**: the namespaced command ran and returned the full 3-part report with findings, a docs check and three fixes. Tests: test-writer was blocked. Headless `-p` mode refused its edit (`"tests/users.test.js" ... a "sensitive file"`) and `npm test` needed approval, so the report said "Added: none" and "npm test: did not run".
3. **The same run again with `--permission-mode acceptEdits --allowedTools "Bash(npm test)" --output-format stream-json --verbose`**, to see the order the agents ran in.
   - The init event shows `quality-gate@inline` and the `quality-gate:quality-pass` command.
   - `route-reviewer` and `docs-checker` were both launched from the same assistant message, as async agents, and their tool calls interleave. So they ran in parallel.
   - `test-writer` was launched only after both had finished.
   - This time test-writer ran `npm test`, and the report says "8 run, 8 pass, 0 fail". Its edit was still refused: `Claude requested permissions to edit .../tests/users.test.js which is a sensitive file.` So no new tests were added. Its drafted tests appear in the report as "expected to fail: 4 of 19", but they were never run.
4. **Fresh marketplace install** with `CLAUDE_CONFIG_DIR=$(mktemp -d)`:
   - `claude plugin marketplace add "$PWD"` printed `✔ Successfully added marketplace: airnovaeurope-tools`.
   - `claude plugin install quality-gate@airnovaeurope-tools` printed `✔ Successfully installed plugin: quality-gate@airnovaeurope-tools (scope: user)`.
   - `claude plugin list` showed `quality-gate@airnovaeurope-tools  Version: 0.1.0  Status: ✔ enabled`.
   - `claude -p "/quality-gate:quality-pass course-api"` in that config failed with `Not logged in · Please run /login` (exit 1). A brand-new config dir has no login, so the installed copy wasn't run headless. The plugin it would load is the same directory that steps 2–3 ran.
5. **`npm test` in `course-api/`**: `# tests 8  # pass 8  # fail 0`.

**What did not work:** in headless runs, test-writer couldn't write test files because of the "sensitive file" permission. The fresh-config session couldn't run because it wasn't logged in. Both are environment limits, not plugin errors. In an interactive session, you approve the test edit when prompted.
