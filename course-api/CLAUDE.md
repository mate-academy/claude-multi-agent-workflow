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

## Conventions
- One route file per resource; mount it in `server.js` under its base path
- All data access goes through `db/store.js` — routes never hold state directly
- Validate input in the route and return `400` on bad input, `404` when a record is missing
- Error responses are JSON in the shape `{ "error": "message" }`

## Agent workflow
The review and test subagents come from the `code-quality` plugin at the repo root (`agents/`, `commands/`, `hooks/`). Load it with `claude --plugin-dir .` from the repo root. Its guard hook (`scripts/agent-guard.js`, tested by `node --test tests/` at the root) enforces each agent's limits.
- `code-quality:code-reviewer` (opus): thorough review of a completed change before commit or merge. Can run only lint, tests and read-only git; writes only its own memory in `.claude/agent-memory/code-quality-code-reviewer/`.
- `code-quality:code-reviewer-quick` (sonnet, Read/Grep/Glob only): fast check of a single-file or few-line edit during development.
- `code-quality:test-writer` (sonnet): coverage, gap or spec-first tests; writes only inside test folders.

Run `/code-quality:check` before committing. It reviews and writes tests in parallel, fills the gaps the review found, then runs a final review. From the repo root the agents run this app's scripts as `npm --prefix course-api ...`.

Limits of the guards:
- The guard fails closed: any hook error blocks the tool call (exit 2), and the hook command ends in `|| exit 2`, so a missing `node` or script blocks too.
- The write guard covers the agents' Edit/Write tools only. `npm test` runs whatever is in `tests/`, so test code could still change other files; it's a guard against mistakes, not a sandbox. code-reviewer checks new tests for side effects. For a hard boundary, turn on Claude Code's sandbox (`/sandbox`).
