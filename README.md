# code-quality: a multi-agent review-and-test plugin for Claude Code

This repository is three things at once:

- **The `code-quality` plugin** for Claude Code: scoped review and test subagents, a guard hook that enforces their limits, a skill, and a `/check` command that runs them as one workflow.
- **The `multi-agent-workflow` marketplace** that offers the plugin, so it installs by name.
- **`course-api/`**, a small Express API that the plugin was built and tested against.

## What the plugin does

Run `/code-quality:check` before you commit. It reviews your uncommitted change and writes tests for it at the same time. It then fills the test gaps the review found, runs a final review, and gives you one report with a verdict and what to fix.

| Piece | Name once installed | What it is |
|---|---|---|
| Command | `/code-quality:check` | The workflow, triggered by one word. Takes an optional scope: files, a folder, or a git range. |
| Subagent | `code-quality:code-reviewer` | Thorough reviewer (Opus). Read/Grep/Glob only; `/check` gives it the diff, lint and test output. |
| Subagent | `code-quality:code-reviewer-quick` | Fast reviewer for one-file edits (Sonnet). Read/Grep/Glob only. |
| Subagent | `code-quality:test-writer` | Writes and updates tests (Sonnet): coverage, gap or spec-first mode. Writes test files only. |
| Skill | `code-quality:express-endpoint` | Checklist for adding or changing an Express endpoint so it passes review the first time. |
| Hook | `hooks/hooks.json` | A `PreToolUse` guard that enforces each subagent's limits on running commands and writing files. |

### How `/code-quality:check` runs

```
1. Scope          coordinator: list changed files, find package.json, tiny or normal?
                  collect the diff and lint output for the reviewer
                        │
2. ┌───────────────────┴───────────────────┐   in parallel
   code-reviewer                      test-writer
   (production code + evidence)       (coverage mode)
   └───────────────────┬───────────────────┘
3. Merge          coordinator: blocking problems + remaining test gaps
                        │
4. Fill gaps      test-writer in gap mode (skipped if there are none)
                        │
5. Final review   coordinator runs the full suite and lint;
                  code-reviewer judges them with the code and new tests
                        │
6. Report         one summary; fixes only after you approve them
```

For a tiny change (one file, about 20 lines), `code-reviewer-quick` does the step 2 review instead. The final review in step 5 always uses the full reviewer. [`NOTES.md`](NOTES.md) explains why step 2 runs in parallel and the rest in sequence.

### The guard

Both reviewers are strictly read-only (Read/Grep/Glob), so the only subagent that can run commands or write files is `test-writer`. `/code-quality:check` runs the diff, lint and tests itself and passes the output to the reviewers.

Plugin subagents ignore `hooks:` in their own frontmatter, so the limits are enforced by one plugin-level hook. `hooks/hooks.json` runs `node "${CLAUDE_PLUGIN_ROOT}/scripts/agent-guard.js"`, which reads `agent_type` from the hook input and applies that agent's rules:

| Agent | May run | May write |
|---|---|---|
| `code-reviewer` | nothing | nothing |
| `code-reviewer-quick` | nothing | nothing |
| `test-writer` | `npm run lint`, `npm test`, `npm run test:coverage`, read-only `git diff/log/status/show` | only files inside a `tests/`, `test/` or `__tests__/` folder |

The reviewers have no Bash or write tools at all; their "nothing" rules are a second line of defence in case one is ever added by mistake.

The npm commands also work as `npm --prefix <folder> ...`, for projects where `package.json` isn't at the root. Git commands accept only a fixed list of read-only flags; pipes, chaining, quotes, absolute paths and `..` are refused. The guard fails closed: any error, a missing `node`, or a missing script blocks the call. The main session and other plugins' agents are never affected.

## Install

Requirements: Claude Code, Node.js (the guard is a Node script) and git.

From the marketplace:

```
/plugin marketplace add mike-pinely/claude-multi-agent-workflow
/plugin install code-quality@multi-agent-workflow
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install code-quality --marketplace mike-pinely/claude-multi-agent-workflow
```

Then run `/reload-plugins` (or restart Claude Code), open a project with uncommitted changes, and run `/code-quality:check`. The marketplace is read from the repository's default branch (`main`).

## Develop and test locally

```
git clone https://github.com/mike-pinely/claude-multi-agent-workflow.git
cd claude-multi-agent-workflow
(cd course-api && npm install)
claude --plugin-dir .
```

This loads the plugin from your working copy. Run `/reload-plugins` after editing plugin files. From the repo root, the agents run the sample API's scripts as `npm --prefix course-api ...`.

| Check | Command (from the repo root) |
|---|---|
| Guard and wiring tests (no install needed) | `node --test tests/` |
| Plugin structure (the same check CI runs) | `node .github/scripts/validate-plugin.js` |
| Claude Code's plugin validator | `claude plugin validate .` |
| Sample API tests and lint | `npm --prefix course-api test` and `npm --prefix course-api run lint` |

The **Validate plugin** GitHub Actions workflow (`.github/workflows/validate.yml`) runs the structure check on every push.

## Repository layout

```
.claude-plugin/
  plugin.json          plugin manifest (name, version, description, license)
  marketplace.json     marketplace catalog listing the plugin (source "./")
agents/                code-reviewer, code-reviewer-quick, test-writer
commands/check.md      the /code-quality:check workflow
skills/express-endpoint/SKILL.md
hooks/hooks.json       PreToolUse guard, via ${CLAUDE_PLUGIN_ROOT}
scripts/agent-guard.js the guard: per-agent rules for Bash and file writes
tests/                 tests for the guard and the plugin wiring
course-api/            sample Express API used to build and test the plugin
NOTES.md               design notes: scoping and orchestration decisions
LICENSE                MIT
```

## Known limits

- The write guard covers the subagents' Edit/Write tools. The test suite runs test files as code, so a test could still change other files. The guard stops mistakes, not deliberate misuse; `code-reviewer` checks new tests for side effects. For a hard boundary, use Claude Code's `/sandbox`.
- The guard recognises agents by the plugin name `code-quality`. If you rename the plugin, update `PLUGIN` in `scripts/agent-guard.js`; a test checks that the two match.

## License

[MIT](LICENSE)
