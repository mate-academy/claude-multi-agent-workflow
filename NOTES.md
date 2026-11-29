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
- **Tests.** The three missing tests were added to `course-api/tests/users.test.js` during this initial trial run of the workflow steps (committed in `4abe3c3`). They were not added by the headless runs in "Live verification" below, where test-writer's edits were refused. `npm test` went from 5/5 to 8/8 passing, and `eslint` is clean.
- **Hook.** For a deliberately broken file (`bar()` undefined), `lint-changed.sh` exits 2 with ESLint's errors. For a clean file it exits 0, and non-JS files are skipped. It finds the nearest ESLint config above the edited file, so it works in any project, and it is referenced only through `${CLAUDE_PLUGIN_ROOT}`.
- **Structure.** `node .github/scripts/validate-plugin.js` passes, and so does `claude plugin validate .`.

## Live verification (2026-11-29, Claude Code 2.1.332, macOS)
1. **`claude plugin validate .`**: pass (`✔ Validation passed`). It lists `commands: quality-gate:quality-pass`, the three `quality-gate:*` agents, the skill and the hook. There is one plugin-directory warning, `No icon (ICON_MISSING)`, which doesn't affect the result.
2. **`claude --plugin-dir . -p "/quality-gate:quality-pass course-api"`**: the namespaced command ran and returned the full 3-part report with findings, a docs check and three fixes. Tests: test-writer was blocked. Headless `-p` mode refused its edit (`"tests/users.test.js" ... a "sensitive file"`) and `npm test` needed approval, so the report said "Added: none" and "npm test: did not run".
3. **The same run again with `--permission-mode acceptEdits --allowedTools "Bash(npm test)" --output-format stream-json --verbose`**, to see the order the agents ran in.
   - The init event shows `quality-gate@inline` and the `quality-gate:quality-pass` command.
   - `route-reviewer` and `docs-checker` were both launched from the same assistant message, as async agents, and their tool calls interleave. So they ran in parallel.
   - `test-writer` was launched only after both had finished.
   - This time test-writer ran `npm test`, and the report says "8 run, 8 pass, 0 fail". Its edit was still refused: `Claude requested permissions to edit .../tests/users.test.js which is a sensitive file.` So this run added no tests. The 8 passing tests were the 5 originals plus the 3 from the initial trial run. Its drafted tests appear in the report as "expected to fail: 4 of 19", but they were never run.
4. **Fresh marketplace install** with `CLAUDE_CONFIG_DIR=$(mktemp -d)`:
   - `claude plugin marketplace add "$PWD"` printed `✔ Successfully added marketplace: airnovaeurope-tools`.
   - `claude plugin install quality-gate@airnovaeurope-tools` printed `✔ Successfully installed plugin: quality-gate@airnovaeurope-tools (scope: user)`.
   - `claude plugin list` showed `quality-gate@airnovaeurope-tools  Version: 0.1.0  Status: ✔ enabled`.
   - `claude -p "/quality-gate:quality-pass course-api"` in that config failed with `Not logged in · Please run /login` (exit 1). A brand-new config dir has no login, so the installed copy wasn't run headless. The plugin it would load is the same directory that steps 2–3 ran.
5. **`npm test` in `course-api/`**: `# tests 8  # pass 8  # fail 0`.

**What did not work:** in headless runs, test-writer couldn't write test files because of the "sensitive file" permission. The fresh-config session couldn't run because it wasn't logged in. Both are environment limits, not plugin errors. In an interactive session, you approve the test edit when prompted. The interactive session below confirms this.

## Interactive run from the marketplace install (2026-11-29)
This was an interactive, logged-in Claude Code session in this repo.

1. **Install.**
   - `/plugin marketplace add .` printed `Added marketplace: airnovaeurope-tools`.
   - `/reload-plugins` printed `Reloaded: 0 plugins · 0 skills · 7 agents · 0 hooks`. The plugin wasn't installed yet.
   - `/plugin install quality-gate@airnovaeurope-tools` printed `✓ Installed quality-gate. Plugin is now active.`
   - `/reload-plugins` printed `Reloaded: 1 plugin · 2 skills · 10 agents · 1 hook · 0 plugin MCP servers · 0 plugin LSP servers`. The three `quality-gate:*` agents and the `quality-pass` and `api-conventions` skills were listed.
2. **`/quality-gate:quality-pass course-api`, run 1** (marketplace-installed copy).
   - `route-reviewer` and `docs-checker` started together, in parallel.
   - Docs: all 5 routes MATCH, with nothing undocumented.
   - The reviewer reported 4 high and 5 medium findings: no type, empty-string or whitespace validation on POST and PUT; non-numeric ids return 404 instead of 400; the store returns live internal objects; there is no JSON error handler or 404 handler.
   - It listed 11 UNTESTED items. `test-writer` then added 18 tests (its edits were allowed this time). `npm test` gave 26 tests: 20 pass, 6 fail.
   - Two of the reviewer's "high" findings were conditional. They said a missing body causes a 500 on Express 5, but the installed version is 4.22.3, and the new missing-body tests pass.
3. **`/quality-gate:quality-pass course-api`, run 2**, on the extended test file.
   - Docs: still all MATCH.
   - The reviewer reported the same bugs and a narrower UNTESTED list.
   - `test-writer` added 18 more tests, and `npm test` gave 44 tests: 28 pass, 16 fail.
   - Its report said the failures were "9 earlier + 7 new". Re-running the suite showed 6 earlier and 10 new. Subagent counts are worth re-checking.
4. **Kept for this PR** (no application code changed): only the new tests that pass against the current code.
   - Run 1 (12): GET /health; the `{error}` body on 404 for GET and PUT; POST with no body, an empty name, or an empty email returns 400; PUT with no body returns 400; PUT with only an email keeps the name; malformed JSON returns 400; an unknown route returns 404; ids increment across creates; a created user can be read back with GET.
   - Run 2 (8): `GET /users/1.5`, `-1` and `0` don't resolve to a user; text/plain and form bodies on POST and PUT return 400; DELETE isn't implemented and leaves the user in place.
   - The final `npm test` gave `# tests 28  # pass 28  # fail 0`, and `eslint` is clean.

## Bugs found by test-writer, not fixed (out of scope for this PR)
The failing tests were removed from `tests/users.test.js` and are recorded here instead.
- `GET /users/abc`: expected 400 `{error}`, actual 404.
- `PUT /users/abc`: expected 400, actual 404.
- `GET /users/1e0` and `GET /users/0x1`: expected not found or 400, actual 200 with user 1, because `Number()` coerces both to 1.
- `POST /users {name:123, email:{}}`: expected 400, actual 201.
- `POST /users {name:"Valid Name", email:123}`: expected 400, actual 201.
- `POST /users {name:"   ", email:"   "}`: expected 400, actual 201.
- `POST /users` with an existing email: expected 409, actual 201. 409 is assumed, not specified.
- `PUT /users/1 {name:"", email:""}`: expected 400, actual 200 with blank values written.
- `PUT /users/1 {name:123}`: expected 400, actual 200.
- `PUT /users/1 {name:null}`: expected 400, actual 200 with `null` written.
- `PUT /users/1 {name:"   "}`: expected 400, actual 200.
- Malformed JSON body: expected 400 `{error}`, actual 400 with Express's HTML error page.
- Unknown route: expected 404 `{error}`, actual 404 with Express's HTML page.
- `store.listUsers()`: expected a copy, actual the internal array, so a caller can push into the store.
