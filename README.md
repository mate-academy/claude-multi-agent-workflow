## Project — Ship your workflow as a plugin
 
Across the course you've built scoped subagents, orchestrated them into workflows, written skills, commands, and hooks, and learned how a plugin packages all of it. Now you'll put it together into one real, shareable thing: a plugin that carries a multi-agent workflow, tested against a live codebase and published so anyone can install it with a single command.
 
Lean on Claude as you go: ask it to scaffold files, look up current syntax, and review your structure. That's how you'd really build one.
 
---
 
### The repository
 
We've provided a repo for your plugin — this is where you'll assemble and publish it. The same Express API from the earlier projects is included here under course-api/; build and test your plugin against it so your subagents and workflow operate on real code rather than a toy example.
 
By the end, the provided repo will be two things at once: the plugin itself, and the marketplace that offers it.
 
---
 
### What you'll build
 
A single plugin that bundles:
 
- Two scoped subagents — purpose-built workers, each limited to the tools and model its job needs.
- A multi-agent workflow command — one command that runs those subagents as a workflow, with at least one parallel step and one dependent step.
- A skill and a hook — to round the plugin into a complete setup, not just agents.
- A manifest, a README, and a marketplace catalog — so the plugin installs by name and you can version it.
---
 
### Before you start

- Have this repo cloned. The course API to test against is included here in `course-api/` — `cd course-api && npm install` once so it's ready to run.
- Skim back over Unit 8 (creating, scoping, and orchestrating subagents) and Unit 9 (plugin structure, `${CLAUDE_PLUGIN_ROOT}`, marketplaces, versioning) — you'll use all of it.
- Decide on a theme for your plugin so the pieces belong together. A 'code quality' plugin (review + tests + a formatting hook) or a 'release' plugin (changelog + version bump + checks) both work well.
---
 
### Tasks
 
#### Task 1 — Scaffold the plugin.
In the provided repo, create the plugin structure: `.claude-plugin/plugin.json` with a `name` and a starting `version`, the component folders you'll need at the root, and a `README.md`. Confirm the layout is right — only `plugin.json` lives inside `.claude-plugin/`, everything else sits at the root.
 
#### Task 2 — Build two scoped subagents.
Add at least two custom subagents in `agents/`. For each one:
- a `description` that names when to use it, in the words a real situation would use;
- a body that says what to do and what to return;
- a `tools` line limited to what the job actually needs (read-only workers get read-and-search tools only);
- a `model` matched to the difficulty of the job.
Make them genuinely different — for example, a read-only reviewer and an agent that writes or edits.
 
#### Task 3 — Orchestrate them into a workflow command.
Add a command in `commands/` whose body runs your subagents as a workflow. It must include at least one parallel step and one dependent (sequential) step — independent work running together, and a step that waits for earlier results. Write the orchestration in plain language, the command is the one-word trigger for the whole flow.
 
#### Task 4 — Round out the bundle: a skill and a hook.
Add one skill (`skills/<name>/SKILL.md`) and one hook (`hooks/hooks.json`) that fit your plugin's theme. If the hook runs a bundled script, reference it through `${CLAUDE_PLUGIN_ROOT}` so it resolves wherever the plugin installs — don't hardcode a path.
 
#### Task 5 — Test it locally.
Load the plugin with `claude --plugin-dir .` from the repo root and run it against the API in  course-api/. Confirm each piece fires by its namespaced name, and that your workflow command orchestrates the subagents in the right order. Use `/reload-plugins` to pick up edits as you refine. Fix anything that doesn't load — start by checking folder placement.
 
#### Task 6 — Publish it as a marketplace.
Add `.claude-plugin/marketplace.json` listing your plugin (its `name` matching `plugin.json`, `source: "./"`, a one-line description). Commit and push. Then, as your own first user, run `/plugin marketplace add <your repo>` and `/plugin install <your-plugin>@<your-marketplace>` in a fresh session, and confirm everything installs and runs cleanly.
 
#### Task 7 — Document it in `NOTES.md`.
Add a `NOTES.md` to the repo covering:
- what the plugin does and how to install it;
- one scoping decision and why you made it (why a subagent got the tools or model it did);
- why your workflow command runs the steps it does in parallel versus in sequence.
---
 
### Definition of Done
 
- [ ] The repo has a valid plugin: `.claude-plugin/plugin.json` with `name` and `version`, component folders at the root, and a `README.md`.
- [ ] At least two subagents in `agents/`, each with a sharp description, a body that states what to return, a scoped `tools` line, and a fitting `model`.
- [ ] A workflow command in `commands/` that orchestrates the subagents with at least one parallel step and one dependent step.
- [ ] A skill in `skills/<name>/SKILL.md` and a hook in `hooks/hooks.json`, both fitting the plugin's theme; any bundled script path uses `${CLAUDE_PLUGIN_ROOT}`.
- [ ] The plugin loads and runs locally via  --plugin-dir against the API in course-api/.
- [ ] `.claude-plugin/marketplace.json` is present and correct, and the plugin installs cleanly via `/plugin marketplace add` + `/plugin install`.
- [ ] `NOTES.md` covers install steps, one scoping decision, and one orchestration decision.
- [ ] Everything is committed and pushed.
---
 
### How to submit
 
Build your plugin in this repo, commit, and open the pull request against the main repository, not your fork,. Make sure `plugin.json`, `marketplace.json`, all your component folders, the `README.md`, and `NOTES.md` are committed, and that the repo installs as a marketplace from a clean checkout.
 
---
 
### How it's checked
 
This project is graded automatically by the **Validate plugin** check that runs on every push — the tick or cross next to your latest commit, with the full run in the Actions tab. When you first open the repo the check is **red**, because there's no plugin yet. It turns **green** once your plugin is complete and correctly structured, and green is the pass. If it's red, open the run: it prints exactly which item is missing or wrong.
 
The check confirms everything that can be read from your files:
- `plugin.json` is valid with a `name` and `version`, and only manifest files sit inside `.claude-plugin/`;
- at least two subagents in `agents/`, each with a `description`, a body, a scoped `tools` line, and a `model` — and genuinely different: at least one read-only worker, and at least one that can write or edit;
- a workflow command in `commands/`;
- a skill at `skills/<name>/SKILL.md` and a hook at `hooks/hooks.json`, with no hardcoded absolute paths (use `${CLAUDE_PLUGIN_ROOT}`);
- `marketplace.json` is valid and lists your plugin under the same `name` as `plugin.json`;
- `README.md` and a real `NOTES.md` are present.

---

## Quality Assistant Plugin

**Name:** `quality-assistant`
**Version:** `0.1.0`

**Marketplace:** `quality-tools`

### Purpose

Code quality review and automated test generation for Claude Code, tested against the Express API in `course-api/`. One command reviews the API source, finds missing test scenarios, adds only the tests that pass against the current code, and then checks that nothing but test files changed.

### Features

- **Read-only code review.** The `code-reviewer` agent reports bugs, missing validation, error-handling gaps and maintainability issues, grouped by severity with file and line references.
- **Test-gap analysis and test writing.** The `test-writer` agent finds missing test scenarios (analysis mode) and writes them (implementation mode).
- **Existing behavior vs. required source changes.** Only tests that pass against the current code are written. Scenarios that need a source change are reported as follow-up recommendations and never written as failing tests.
- **Baseline and verification.** The command records a test baseline and a SHA-256 manifest of the project, then compares both after the run.
- **Shared standards.** The `quality-standards` skill holds the validation checklist, status codes, error shape and test conventions that the agents work from.
- **Source protection hook.** A `PreToolUse` hook blocks Write and Edit on `course-api/` outside `course-api/tests/` (see [Hook protection](#hook-protection-and-its-limitations)).

### Installation

The repository is both the plugin and its marketplace (`quality-tools`). The marketplace can only be added from GitHub once these files are pushed.

**From the development branch (before the work is merged).** Push the `build-quality-assistant` branch, then add the marketplace pinned to that branch:

```
/plugin marketplace add toffio17/claude-multi-agent-workflow#build-quality-assistant
/plugin install quality-assistant@quality-tools
```

The `#<ref>` suffix pins the marketplace to a branch or tag, as described in the [Claude Code marketplace docs](https://code.claude.com/docs/en/discover-plugins). A pinned marketplace follows that branch. To switch to another ref, remove the marketplace and add it again with the new one.

**After the work is merged.** Add the marketplace without a ref to use the default branch:

```
/plugin marketplace add toffio17/claude-multi-agent-workflow
/plugin install quality-assistant@quality-tools
```

If the work is merged into another repository through a pull request, use that repository's `owner/repo` in place of `toffio17/claude-multi-agent-workflow`.

**Without GitHub.** To try the plugin from a local clone without installing it, run `claude --plugin-dir .` from the repository root. Use `/reload-plugins` after editing.

Marketplace installation from GitHub was tested on the `build-quality-assistant` branch and succeeded: `/plugin marketplace add toffio17/claude-multi-agent-workflow#build-quality-assistant` added the `quality-tools` marketplace, and `/plugin install quality-assistant@quality-tools` installed the plugin and made it active.

Install the API's dependencies once so the tests can run:

```
cd course-api
npm install
```

### Usage: the quality-check command

```
/quality-assistant:quality-check
```

Run it from the project root, the folder that contains `course-api/`. It stops before doing anything else if the baseline test suite has failures. It does not edit application source, `package.json`, lockfiles, config or docs. The only files it may create or change are inside `course-api/tests/`, and only the `test-writer` agent does that. It ends with a report that covers review findings, missing scenarios, tests added, baseline versus final results, verification results and follow-up actions.

### Workflow architecture

The command is the orchestrator. It runs commands and consolidates and verifies results, and it delegates all analysis and all test writing to the two agents.

| Phase | What happens | Who |
|-------|--------------|-----|
| 1. Baseline | Run `npm test`. Save a copy of the original tests and a SHA-256 manifest of the whole project. Load the `quality-standards` skill. | Orchestrator |
| 2. Parallel analysis | The two agents run together in one batch. A second manifest then confirms this phase changed nothing. | `code-reviewer` and `test-writer` (analysis mode) |
| 3. Consolidation | Merge the two reports, remove duplicates, and split scenarios into "verifies existing behavior" and "requires a source change". | Orchestrator |
| 4. Dependent implementation | Starts only after Phase 3. Writes the selected scenarios that match existing behavior. | `test-writer` (implementation mode) |
| 5. Verification | Re-run the tests. Compare the final manifest and the original tests with the baseline. Scan added lines for `.skip`, `.only`, `todo` and `process.exit`. | Orchestrator |
| 6. Report | Findings, scenarios, tests added, baseline versus final results, verification and follow-up. | Orchestrator |

| Component | File | Scope |
|-----------|------|-------|
| Agent | `agents/code-reviewer.md` | Tools: `Read, Grep, Glob`. Model: `sonnet`. Never changes files. |
| Agent | `agents/test-writer.md` | Tools: `Read, Grep, Glob, Write, Edit`. Model: `sonnet`. Touches only test files. |
| Command | `commands/quality-check.md` | The six-phase workflow above. |
| Skill | `skills/quality-standards/SKILL.md` | Standards only. It does not authorize any source change. |
| Hook | `hooks/hooks.json` | Runs `scripts/protect-source.js` through `${CLAUDE_PLUGIN_ROOT}`. |
| Script | `scripts/protect-source.js` | The hook's logic. `scripts/protect-source.test.js` is its test file. |

### Hook protection and its limitations

The hook runs before every Write or Edit. It allows writes under `course-api/tests/` and anywhere outside `course-api/`, and blocks writes to anything else inside `course-api/` (source, `package.json`, config, dependencies). It fails closed: malformed hook input, a missing path, a path it cannot resolve, or a permission or other unexpected filesystem error while locating `course-api/` is blocked. Only a genuinely missing `course-api/` is treated as nothing to protect. Paths are checked both as written and with symbolic links and junctions resolved, so a `tests/` link into the source tree does not make the source writable.

**This is a guardrail against accidental edits, not a security boundary.** From the script's own notes:

- Only the Write and Edit tools are checked. Bash commands (`sed -i`, redirects, `git checkout`, `npm install`), NotebookEdit, MCP filesystem tools, other programs and edits outside Claude Code are not.
- A link swapped between the check and the write is not detected.
- Hard links are not detectable.
- Windows 8.3 short names, alternate data streams and Git Bash style paths (`/d/...`) are not normalized.
- Case sensitivity is taken from the operating system, and per-directory overrides are not detected.
- Only a folder named exactly `course-api` is protected.

The command's end-of-run manifest comparison is a second, separate check. It catches changes made by any tool, but only after the fact, and it does not undo them.

### Validation results

The plugin was installed from the marketplace (`quality-tools`) and `/quality-assistant:quality-check` was run against `course-api/`, with these results:

| | Tests | Pass | Fail | Skipped | Cancelled |
|---|---|---|---|---|---|
| Baseline | 26 | 26 | 0 | 0 | 0 |
| Final | 47 | 47 | 0 | 0 | 0 |

- Marketplace installation successful.
- 26 baseline tests, unchanged and in their original order.
- 21 additional tests generated: 20 in `course-api/tests/users.test.js` and 1 in `course-api/tests/health.test.js`.
- 47 passing tests in total, with 0 failures, 0 skipped and 0 cancelled.
- 14 code review findings (6 High, 3 Medium, 5 Low, none Critical). They need source changes and are not fixed. The main ones are the missing JSON 404 and error handlers, missing type, format, uniqueness and id validation, and a store that returns its internal objects.
- Hook tests (`node --test scripts/protect-source.test.js`): 50 tests, 48 passed, 0 failed, 2 skipped (the two Windows file-symlink cases).
- Fail-closed root detection corrected: the hook now treats only a genuinely missing `course-api/` as nothing to protect. Permission and other unexpected filesystem errors while looking for it block the edit.
- Workflow permissions and `BASE` path clarified: the command permits exactly `git rev-parse --show-toplevel`, and `BASE` is documented as the actual temporary baseline path, substituted and double-quoted in every later command.
- Parallel and sequential orchestration verified: the `code-reviewer` and `test-writer` (analysis mode) ran together in one batch, and the implementation phase ran afterwards using both reports.
- All previous tests and the application source were preserved. The manifest comparison showed changes only in the two test files, and the original tests have no removed or reordered lines.

### Directory structure

```
.
├── .claude-plugin/
│   ├── plugin.json
│   └── marketplace.json
├── agents/
│   ├── code-reviewer.md
│   └── test-writer.md
├── commands/
│   └── quality-check.md
├── hooks/
│   └── hooks.json
├── scripts/
│   ├── protect-source.js
│   └── protect-source.test.js
├── skills/
│   └── quality-standards/
│       └── SKILL.md
└── course-api/          (the Express API the plugin works on)
```
