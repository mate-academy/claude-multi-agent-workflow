# Course API

A small Express API used as the working project throughout the Claude Code course.

## Commands
- `npm run dev` — start the API locally on port 3000
- `npm test` — run the test suite (Node's built-in test runner)
- `npm run test:coverage` — run the tests with a coverage report
- `npm run lint` — lint the codebase with ESLint

## Architecture
- `server.js` — entry point; creates the Express app, mounts the routers, and listens
- `routes/` — one file per resource (`users.js`, `health.js`), each exporting an Express router
- `db/store.js` — the in-memory data helper that every route reads and writes through
- `.claude/hooks/` — guard hooks that limit what the subagents can run and write; tested in `tests/hooks.test.js`

## Conventions
- One route file per resource; mount it in `server.js` under its base path
- All data access goes through `db/store.js` — routes never hold state directly
- Validate input in the route and return `400` on bad input, `404` when a record is missing
- Error responses are JSON in the shape `{ "error": "message" }`

## Agent workflow
Project subagents live in `.claude/agents/`; their limits are enforced by hooks in `.claude/hooks/`.
- `code-reviewer` (opus, read-only; writes only its own memory in `.claude/agent-memory/code-reviewer/`): thorough review of a completed change before commit or merge
- `code-reviewer-quick` (sonnet, read-only): fast check of a single-file or few-line edit during development
- `test-writer` (sonnet, writes only under `tests/`): coverage-driven or spec-first tests, after review

Limits of the guards:
- The hooks fail closed: any hook error blocks the tool call (exit 2), and each hook command ends in `|| exit 2` so a missing `node` or script blocks too.
- The write guard covers the agents' Edit/Write tools only. `npm test` runs whatever is in `tests/`, so test code could still change other files; it's a guard against mistakes, not a sandbox. code-reviewer checks new tests for side effects. For a hard boundary, turn on Claude Code's sandbox (`/sandbox`).
- After changing a hook or an agent's hook wiring, run `npm test` (it includes `tests/hooks.test.js`) and restart Claude Code so agents pick up the change.

After implementing a feature or a non-trivial change, run this loop:
1. **code-reviewer**: review the change and fix any blockers or majors it reports.
2. **test-writer**: pass it the reviewer's "Untested behaviour" list; it adds tests and reports suspected bugs.
3. Fix any production bugs test-writer reports (it marks them `todo: 'BUG: ...'`), then remove those `todo` markers.
4. **code-reviewer** again: confirm the fixes and new tests; finish when the verdict is APPROVE or APPROVE WITH NITS.

For a planned endpoint, start with test-writer in spec-first mode, implement until its `todo` tests pass, then run steps 1–4.
Use code-reviewer-quick for small edits in between; escalate to code-reviewer when it says ESCALATE.
