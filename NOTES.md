# NOTES: the `code-quality` plugin

## What it does

`code-quality` reviews and tests a change before you commit it. It bundles:

| Piece | Name once installed | Job |
|---|---|---|
| Subagent | `code-quality:code-reviewer` | Thorough review of a finished change: bugs, project conventions, security, untested behaviour. Opus. |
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

## Scoping decision: the reviewer gets Bash, the quick reviewer doesn't

The two reviewers do the same kind of job but at different depths, and their tools and models follow from that.

- **`code-reviewer` gets `Read, Grep, Glob, Bash` and Opus.** It is the last word before a commit: it does the step 2 review for a normal change, and it always does the final check in step 5. To judge a change it needs evidence that reading alone can't give: the actual diff (`git diff`, including untracked files from `git status`), lint output, and whether the suite passes. Finding real bugs by tracing edge cases is the hardest reasoning in the plugin, so it gets the strongest model. Bash is a big grant for a "read-only" agent, so the guard hook narrows it to `npm run lint`, `npm test` and read-only `git diff/log/status/show` with an exact list of allowed flags. That list exists because `git diff --output=FILE` writes a file even though `git diff` sounds harmless. Absolute paths, `..`, pipes, chaining and quotes are all refused. Its `memory: project` setting quietly adds Edit/Write, so the guard limits those to its own memory folder.
- **`code-reviewer-quick` gets only `Read, Grep, Glob` and Sonnet.** It checks a one-file edit, so the coordinator (`/check`) can simply put the diff in its prompt. It doesn't need a shell to find out what changed, and without one it is truly read-only with nothing to guard. Sonnet is enough for "is this small change obviously wrong?", and it can answer ESCALATE when it isn't sure.
- **`test-writer` gets `Edit` and `Write` (plus Bash to run the tests) and Sonnet.** Writing tests follows clear patterns. The guard limits its writes to files inside a `tests/`, `test/` or `__tests__/` folder, so it reports production bugs (as `todo: 'BUG: …'` tests) instead of fixing them itself.

Why the limits live in a plugin hook and not in each agent's frontmatter: while building this I tested a throwaway plugin and found that **plugin agents ignore `hooks:` in their own frontmatter**. A plugin-level `PreToolUse` hook does fire, and its input carries `agent_type` (e.g. `code-quality:test-writer`). So one guard applies each agent's rules from a table. It leaves the main session and other plugins' agents alone, and it fails closed: any error, a missing `node`, or a missing script blocks the call (exit 2).

## Orchestration decision: what runs in parallel, what waits

`/code-quality:check` runs six steps:

1. **Scope** (coordinator): list the changed files, find the folder that has `package.json`, decide whether the change is tiny or normal. If nothing changed, stop.
2. **Review ‖ write tests (parallel).** The reviewer (`code-reviewer`, or `code-reviewer-quick` for a tiny change) reviews the production code while `test-writer` measures coverage and tests the changed behaviour. Both agents start in one message.
3. **Merge** (coordinator; waits for both): combine the blocking findings and suspected bugs, remove duplicates, and list the reviewer's "untested behaviour" items that the test writer didn't cover.
4. **Fill gaps** (`test-writer` in gap mode; waits for step 3). Skipped if there are no gaps.
5. **Final review** (`code-reviewer`; waits for steps 2–4): runs the full suite and lint, checks the new tests for side effects, and gives the verdict.
6. **Report** (coordinator), then ask before fixing anything.

**Why step 2 is parallel.** The two jobs don't need each other's results. Coverage measurement tells `test-writer` what's untested without waiting for a review, and the reviewer reads production code that `test-writer` never touches. Running them together means the two longest jobs in the workflow overlap instead of queuing. The risk is that they collide, so the command keeps them apart. The reviewer reviews production files only and skips the test run in this round, because the tests are mid-edit and their results would be misleading. Test files are left to the final review.

**Why steps 3–5 run in order.** Each needs the output of the one before it.
- Step 4 can't start until the review exists: the reviewer's "untested behaviour" list is exactly its input, after step 3 removes what step 2 already covered. Starting it earlier would mean guessing.
- Step 5 has to see the finished code and every new test. Only then can it confirm the suspected bugs, check test side effects, and run the suite on a stable tree.

So the only parallel step is the one where the work is truly independent, and everything after it waits for what it needs.

**Why the coordinator never edits files.** `/check` gathers evidence and reports it. Production fixes happen only after you say yes, and then you run `/check` again. That keeps every change to production code visible and reviewed.

## Known limits

- The write guard covers the agents' Edit/Write tools only. The test suite runs test files as code, so a malicious test could still change other files. The guard stops mistakes; it isn't a sandbox. `code-reviewer` checks new tests for side effects. For a hard boundary, use Claude Code's `/sandbox`.
- The guard identifies agents by their plugin name (`code-quality:…`). If the plugin is renamed, `PLUGIN` in `scripts/agent-guard.js` must change too; a test checks that it matches `plugin.json`.
