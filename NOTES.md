# NOTES — code-quality plugin

## What the plugin does and how to install it

`code-quality` packages a multi-agent code quality workflow for the Express API in `course-api/`:

- **`/quality-check`** — one command that runs the whole flow: a read-only review and a test/lint pass execute in parallel, then a dependent fix pass applies concrete fixes and re-runs the tests.
- **`code-reviewer`** (agent) — read-only reviewer that checks code against the project conventions in `course-api/CLAUDE.md` and returns a structured verdict (PASS/FAIL + findings).
- **`fix-applier`** (agent) — takes concrete findings and applies minimal edits, verifying with `npm test`.
- **`review-checklist`** (skill) — the convention checklist both the agents and a human can invoke as a reference.
- **PostToolUse lint hook** — lints every edited `.js` file with the project's own ESLint config; lint errors are fed back to Claude immediately.

### Install

```
/plugin marketplace add walidatorkh/claude-multi-agent-workflow
/plugin install code-quality@code-quality-marketplace
```

Then, in a project with the same conventions (or `course-api/` itself), run `/quality-check`.

## Scoping decision

**`code-reviewer` gets `tools: Read, Grep, Glob` only — deliberately no Edit/Write/Bash.** A reviewer's product is trust: its findings drive what another agent edits, so it must not be able to change what it reviews, and it doesn't need to run anything to do its job. `fix-applier` gets the opposite cut: `Edit` for minimal fixes plus `Bash` only to run `npm test` and `npm run lint` — enough to apply and verify a change, not enough to browse the web or restructure the repo. Both run on `sonnet`: the work is convention-checking and mechanical fixes against a written standard (`CLAUDE.md`), not open-ended design, so the model doesn't need to be the most capable (or most expensive) one.

## Orchestration decision

**Parallel: review ∥ tests+lint.** These two checks share no data — the reviewer reads code, the tests exercise behavior — so running them sequentially would only add wall-clock time with no dependency to honor. The command says explicitly: "launch them together, not one after the other."

**Dependent: fix pass waits for both.** The `fix-applier` input is the _union_ of the reviewer's findings and the tests'/lint's failures — it cannot start before both results exist. Merging the lists first also lets the workflow drop `nit`-level review items in one place and skip the fix agent entirely when the combined list is empty, instead of dispatching an agent to do nothing.
