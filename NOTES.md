# NOTES: the `code-quality` plugin

## What it does

`code-quality` reviews and tests a change before you commit it. It bundles:

| Piece | Name once installed | Job |
|---|---|---|
| Subagent | `code-quality:code-reviewer` | Thorough review of a finished change: bugs, project conventions, security, untested behaviour. Opus, read-only. |
| Subagent | `code-quality:code-reviewer-quick` | Cheap sanity check of a one-file edit. Sonnet, read-only. |
| Subagent | `code-quality:test-writer` | Writes and updates tests: coverage, gap or spec-first mode. Sonnet. |
| Command | `/code-quality:check` | The workflow: review and test in parallel, fill the gaps, then a final review. |
| Skill | `code-quality:express-endpoint` | Checklist for adding or changing an Express endpoint so it passes review the first time. |
| Hook | `hooks/hooks.json` | Guard (`scripts/agent-guard.js`, run via `${CLAUDE_PLUGIN_ROOT}`) that enforces what each subagent may run and write. |

It was built and tested against the Express API in `course-api/`.

## Install

From the marketplace (this repo is both the plugin and its marketplace):

```
/plugin marketplace add mike-pinely/claude-multi-agent-workflow
/plugin install code-quality@multi-agent-workflow
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install code-quality --marketplace mike-pinely/claude-multi-agent-workflow
```

Then run `/reload-plugins` (or restart Claude Code) and run `/code-quality:check` in a project that has uncommitted changes. `/plugin marketplace add` reads the repository's default branch, so the plugin installs this way once it is merged to `main`.

For local development, from the repo root:

```
cd course-api && npm install && cd ..
claude --plugin-dir .
```

This loads the plugin straight from the working copy; check that `/code-quality:check` appears and that `/agents` lists the three `code-quality:` agents. Use `/reload-plugins` after editing plugin files. The guard's own tests run from the repo root with `node --test tests/`. They need Node only: no install, no dependencies. `README.md` lists the other checks and the repository layout.

Requirements: Node.js (the guard hook is a Node script) and git.

## Scoping decision: both reviewers are strictly read-only

The two reviewers get only `Read, Grep, Glob`, and no `memory` either. The coordinator gathers the evidence they need. `test-writer` is the only agent that can run commands or write files.

- **Why read-only, even for the reviewer that needs lint and test results.** A reviewer's job is judgement, not action. The evidence it needs (the diff, lint output, test results) is deterministic command output that the coordinator can produce just as well, so `/code-quality:check` runs those commands itself and pastes the output into the reviewer's prompt. That keeps every reviewer honest by construction: no shell to misuse, no files to touch, nothing to guard. An earlier version gave `code-reviewer` a guarded Bash (lint, tests, read-only git with an allow-list of flags, because even `git diff --output=FILE` writes a file). It also had `memory: project`, which quietly adds Edit/Write. Both were removed: a narrow tool list is simpler and safer than a broad one with rules on top, and a "read-only" worker should have read-and-search tools only.
- **Why Opus for `code-reviewer`, Sonnet for `code-reviewer-quick`.** `code-reviewer` is the last word before a commit: it does the step 2 review for a normal change and always does the final check in step 5. Finding real bugs by tracing edge cases is the hardest reasoning in the plugin, so it gets the strongest model. `code-reviewer-quick` only answers "is this one-file change obviously wrong?", which Sonnet handles well, and it can answer ESCALATE when it isn't sure.
- **Why `test-writer` gets `Edit`, `Write` and `Bash`, on Sonnet.** It has to create test files and run the suite and coverage to know what's untested and whether its tests pass. Writing tests follows clear patterns, so Sonnet is enough. Because it's the one agent with real power, the guard hook limits it: writes only to files inside a `tests/`, `test/` or `__tests__/` folder, and commands only to `npm test`, `npm run test:coverage`, `npm run lint` and read-only git. So it reports production bugs (as `todo: 'BUG: …'` tests) instead of fixing them itself.

Why the limits live in a plugin hook and not in each agent's frontmatter: while building this I tested a throwaway plugin and found that **plugin agents ignore `hooks:` in their own frontmatter**. A plugin-level `PreToolUse` hook does fire, and its input carries `agent_type` (e.g. `code-quality:test-writer`). So one guard applies each agent's rules from a table: `test-writer`'s limits, plus no-commands and no-writes rules for the two reviewers as a second line of defence. It leaves the main session and other plugins' agents alone, and it fails closed: any error, a missing `node`, or a missing script blocks the call (exit 2).

## Orchestration decision: what runs in parallel, what waits

`/code-quality:check` runs six steps:

1. **Scope** (coordinator): list the changed files, find the folder that has `package.json`, decide whether the change is tiny or normal, and collect the reviewer's evidence (the diff and lint output). If nothing changed, stop.
2. **Review ‖ write tests (parallel).** The reviewer (`code-reviewer`, or `code-reviewer-quick` for a tiny change) reviews the production code while `test-writer` measures coverage and tests the changed behaviour. Both agents start in one message.
3. **Merge** (coordinator; waits for both): combine the blocking findings and suspected bugs, remove duplicates, and list the reviewer's "untested behaviour" items that the test writer didn't cover.
4. **Fill gaps** (`test-writer` in gap mode; waits for step 3). Skipped if there are no gaps.
5. **Final review** (waits for steps 2–4): the coordinator runs the full suite and lint on the finished code, then `code-reviewer` judges that output together with the code and the new tests, checks the tests for side effects, and gives the verdict.
6. **Report** (coordinator), then ask before fixing anything.

**Why step 2 is parallel.** The two jobs don't need each other's results. Coverage measurement tells `test-writer` what's untested without waiting for a review, and the reviewer reads production code that `test-writer` never touches. Running them together means the two longest jobs in the workflow overlap instead of queuing. The risk is that they collide, so the command keeps them apart. The reviewer reviews production files only, and the coordinator runs lint but not the tests for it in this round, because the tests are mid-edit and their results would be misleading. Test files are left to the final review.

**Why steps 3–5 run in order.** Each needs the output of the one before it.
- Step 4 can't start until the review exists: the reviewer's "untested behaviour" list is exactly its input, after step 3 removes what step 2 already covered. Starting it earlier would mean guessing.
- Step 5 has to see the finished code and every new test. Only then can the coordinator run the suite on a stable tree and the reviewer confirm the suspected bugs and check test side effects.

So the only parallel step is the one where the work is truly independent, and everything after it waits for what it needs.

**Why the coordinator never edits files.** `/check` gathers evidence and reports it. Production fixes happen only after you say yes, and then you run `/check` again. That keeps every change to production code visible and reviewed.

## Known limits

- The write guard covers the agents' Edit/Write tools only. The test suite runs test files as code, so a malicious test could still change other files. The guard stops mistakes; it isn't a sandbox. `code-reviewer` checks new tests for side effects. For a hard boundary, use Claude Code's `/sandbox`.
- The guard identifies agents by their plugin name (`code-quality:…`). If the plugin is renamed, `PLUGIN` in `scripts/agent-guard.js` must change too; a test checks that it matches `plugin.json`.
