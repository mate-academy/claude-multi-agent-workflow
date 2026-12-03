# NOTES: quality-assistant

Project notes for Task 7. For the project brief and the plugin overview, see `README.md`.

**Status:** the plugin was installed through the marketplace from GitHub (`build-quality-assistant` branch) and the workflow was run against `course-api/`. Results are in section 5. The local Kodree validator (`node .github/scripts/validate-plugin.js`) was run before the final commit. The result of the GitHub "Validate plugin" check on the pushed commit is not recorded here.

## 1. What the plugin does

`quality-assistant` reviews the Express API in `course-api/`, finds missing tests, adds the tests that match the current behavior, and checks that nothing except test files changed.

- **`code-reviewer` agent.** Read-only review of `server.js`, `routes/` and `db/`. Findings are grouped by severity, with file and line references.
- **`test-writer` agent.** Finds missing test scenarios (analysis mode) and writes tests (implementation mode).
- **`/quality-assistant:quality-check` command.** Runs the whole six-phase workflow.
- **`quality-standards` skill.** The validation checklist, status codes, error shape and test conventions the agents work from.
- **`PreToolUse` hook.** Blocks Write and Edit on `course-api/` outside `course-api/tests/`.
- **Existing behavior vs. required source changes.** A scenario is written as a test only if it passes against the current code. Scenarios that need a source change are reported as follow-up recommendations and never written as failing tests.

## 2. Installation and usage

The marketplace is `quality-tools` and the plugin is `quality-assistant`. In Claude Code:

```
/plugin marketplace add toffio17/claude-multi-agent-workflow
/plugin install quality-assistant@quality-tools
```

Until the work is merged, install from the development branch:

```
/plugin marketplace add toffio17/claude-multi-agent-workflow#build-quality-assistant
/plugin install quality-assistant@quality-tools
```

The branch form needs the branch pushed to GitHub first. To try the plugin from a local clone without GitHub, run `claude --plugin-dir .` from the repository root, then `/reload-plugins` after edits.

Install the API's dependencies once (`cd course-api && npm install`). Then, from the project root:

```
/quality-assistant:quality-check
```

The command stops before changing anything if the baseline tests fail. It ends with a report of findings, missing scenarios, tests added, baseline versus final results, verification results and follow-up actions.

## 3. Agent scoping decisions

| Agent | Tools | Model |
|-------|-------|-------|
| `code-reviewer` | `Read, Grep, Glob` | `sonnet` |
| `test-writer` | `Read, Grep, Glob, Write, Edit` | `sonnet` |

- **The reviewer cannot write.** It has read and search tools only, so a review can never change the code it is reviewing. This also fits the parallel analysis phase, where two agents read the same files at once.
- **The test-writer can write, but it has no Bash.** It needs Write and Edit to create test files. Without Bash it cannot run `sed -i`, redirects, `git` or `npm install`, so it cannot change source or dependencies by that route. The cost is that it cannot run the tests it writes. It says so in its report, and the orchestrator runs the suite instead. This is why Phase 5 is separate from Phase 4.
- **Both agents run on `sonnet`.** The jobs are bounded reading and pattern work on a small codebase: spotting missing validation, and writing short `node:test` and `supertest` tests that follow a fixed convention. A larger model was not needed. The orchestrator carries the judgment-heavy steps itself: consolidation and verification.
- **The agents cannot load skills.** The orchestrator loads `quality-standards` and passes the relevant standards in each agent's prompt.

## 4. Orchestration decisions: parallel and sequential

| Phase | Mode | Why |
|-------|------|-----|
| 1. Baseline | Sequential | The test baseline and manifest must exist before anything else runs. |
| 2. Analysis | **Parallel** | The reviewer and the test-writer (analysis mode) are independent. Neither needs the other's output, and both are read-only. Running them in one batch saves time, and each agent forms its view without seeing the other's findings. |
| 2b. Read-only check | Sequential | A second manifest confirms the parallel phase changed nothing. |
| 3. Consolidation | Sequential | It needs both reports. It merges duplicates and splits scenarios into "existing behavior" and "requires a source change". |
| 4. Implementation | **Dependent** | It writes only the scenarios Phase 3 selected, so it cannot start earlier. |
| 5. Verification | Sequential | It compares the final state to the baseline, so it must run after all writes. |
| 6. Report | Sequential | It summarizes everything above. |

The split follows data dependence: work runs in parallel only where nothing is shared except read access.

## 5. Validation results

All numbers below were observed in this project. Nothing is estimated.

**API tests (`npm test`, `course-api/`)**

| | Tests | Pass | Fail | Skipped | Cancelled |
|---|---|---|---|---|---|
| Baseline | 26 | 26 | 0 | 0 | 0 |
| Final | 47 | 47 | 0 | 0 | 0 |

- Marketplace installation successful (`quality-tools`, then `quality-assistant@quality-tools`).
- 26 baseline API tests.
- 21 additional API tests: 20 in `course-api/tests/users.test.js` and 1 in `course-api/tests/health.test.js`.
- 47 passing API tests in total, with 0 failures, 0 skipped and 0 cancelled.
- The manifest comparison showed changes only in the two test files. The original tests have no removed or reordered lines, and the new tests are whole `test(...)` blocks appended after the last original test. No `.skip`, `.only`, `todo` or `process.exit` was added.
- Application source (`server.js`, `routes/`, `db/`), `package.json` and the lockfile were not changed.
- Parallel and sequential orchestration verified: both analysis agents ran in one batch and both reported, and the implementation phase ran afterwards using their reports. The `quality-standards` skill was loaded before the analysis.

**Hook tests (`node --test scripts/protect-source.test.js`)**

- 50 tests: 48 passed, 0 failed, 2 skipped.
- 13 regression tests were added for fail-closed root detection: a genuinely missing `course-api/` (or one that is a plain file) is allowed, while permission and I/O errors (`EACCES`, `EPERM`, `EIO`, `ELOOP`) while looking for `course-api/` block, including on a nearer root candidate. They fail against the previous hook (10 failures) and pass now.
- The case-sensitivity test now probes the real file system and skips, instead of assuming the OS default, when the two disagree.
- Both skips are file-symlink tests. This Windows machine cannot create file symlinks without Developer Mode or elevation, so those two cases were not exercised here.

**Local plugin validation**

- `claude plugin validate .` reported "Validation passed with warnings". The one warning is that the plugin has no icon.

**Code review.** The reviewer reported 14 findings (6 High, 3 Medium, 5 Low, none Critical). They are not fixed, because the workflow may not change source. The main ones are the missing JSON 404 and error handlers, the missing type, format, uniqueness and id validation, and a store that returns its internal objects.

## 6. Known limitations

**Auto Mode classifier failure.** On the first run of the workflow, both of the `test-writer`'s writes to `course-api/tests/` were rejected with: "The server-side auto mode classifier gave no verdict... a hard failure, not a transient one". No tests were added on that run. The agent stopped and reported it, and the orchestrator did not write the tests itself. A later run completed. The cause of the failure was not determined.

**User-approved local permission settings exception.** During Phase 2 of the second run, Claude Code saved `.claude/settings.local.json` after the user approved two "always allow" rules (`Bash(git diff *)` and `Bash(echo "exit=$?")`). The snapshot comparison reported it as a new file. The user confirmed they approved it, and it was treated as a known exception for that run only. It is git-ignored. The comparison itself was not loosened, and no source file changed. A narrower fix is proposed but not implemented: run the verification commands as plain single commands so they stop triggering prompts, and check the file's content instead of excluding it.

**Hook limitations.** The hook is a guardrail against accidental edits, not a security boundary.
- It checks only the Write and Edit tools. Bash, NotebookEdit, MCP filesystem tools and edits made outside Claude Code are not checked.
- A link swapped between the check and the write is not detected, and hard links cannot be detected.
- Windows 8.3 short names, alternate data streams and Git Bash style paths are not normalized.
- Case sensitivity comes from the operating system. Per-directory overrides are not detected.
- Only a folder named exactly `course-api` is protected.

**Snapshot limitations.** The verification step is strict and unchanged, and it is also limited.
- It compares SHA-256 hashes of every file. It skips only `node_modules/`, `.git/`, `coverage/`, `.nyc_output/`, `dist/` and `build/`, so changes inside those folders are not detected.
- It detects changes after the fact. It does not prevent them and does not undo them.
- It compares only at fixed points (baseline, after analysis, final). A file changed and then restored between two points is not seen.
- It flags any new or changed file anywhere in the project, including files that Claude Code itself writes, such as the permission file above.
