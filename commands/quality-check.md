---
description: Run the full quality workflow on course-api. Baseline tests and file snapshot, parallel code review and test-gap analysis, consolidation, test generation, and strict verification.
allowed-tools: Agent, Task, Skill, Read, Glob, Grep, Bash(npm test:*), Bash(node -e:*), Bash(git diff:*)
---

# Quality Check

Run the quality workflow on the Express API in `course-api/`. Follow the phases below in order. Do not skip a phase and do not start a phase before the previous one has finished, except where Phase 2 says to run two agents in parallel.

## Ground rules

- You are the **orchestrator**. You run commands, delegate to subagents, consolidate their output, and verify results.
- **Delegate all analysis and all test writing to the subagents.** Never review the source or write tests yourself, and never substitute your own analysis for an agent's report. If an agent fails or returns nothing useful, report that in the final report instead of filling the gap yourself.
- Always call the agents by their namespaced names: `quality-assistant:code-reviewer` and `quality-assistant:test-writer`.
- Never modify application source, `package.json`, lockfiles, ESLint config, docs, or any other configuration. Only files inside `course-api/tests/` may be created or modified, and only by the `quality-assistant:test-writer` agent in Phase 4.
- Never weaken, delete, or skip assertions to make a test pass.
- Report results as they are. Do not hide or soften failures.

## Shell notes (Windows, macOS, Linux)

- Run every command with the Bash tool, from the **project root** (the directory that contains `course-api/`). This command must be started from the project root. It does not search parent directories and has no fallback for finding the root. Before anything else, check this with the Glob tool, using the pattern `course-api/package.json` and no `path` argument, so it searches only the current directory. If it finds nothing, or `course-api/` is missing, **stop immediately** and tell the user: "Restart Claude Code from the project root (the folder that contains `course-api/`) and run this command again." Do not run any other command and do not continue to Phase 1.
- Use only the commands written in this file: `npm test --prefix course-api`, `node -e "..."` one-liners, and `git diff --no-index`. They behave the same in Git Bash, PowerShell, and POSIX shells. Do not use shell redirection (`>`) to write files and do not depend on any script from the plugin's installation directory. Everything needed is in this file.
- The `node -e` one-liners need Node.js 16.7 or newer, which the project already requires to run its tests.
- `git diff --no-index` exits with code 1 when the files differ and 0 when they are identical. Exit code 1 is a result, not an error.

## Phase 1: Baseline

1. Run `npm test --prefix course-api`.
2. Record the baseline from the runner's summary: **tests, pass, fail, skipped, cancelled**, and the names of the existing tests. **Stop here if `fail` or `cancelled` is above 0, or if the suite cannot run.** Report the failing output and tell the user to fix the failures before running this command again. Do not continue to the next phase.
3. Create a baseline folder outside the project. This copies the original tests and prints the folder path. Call that path `BASE`. `BASE` is **not** a shell variable and not a literal folder name: it stands for the exact path the command prints (for example `C:/Users/me/AppData/Local/Temp/qa-baseline-AbC123`). Remember that printed path and substitute it, as a double-quoted string, wherever `BASE` appears in a later command or file path, for example `"C:/Users/me/AppData/Local/Temp/qa-baseline-AbC123/manifest.txt"`. Quote every substituted path, because temporary folders can contain spaces (typical on Windows). Never type the word `BASE` into a command:

   ```
   node -e "const fs=require('fs'),os=require('os'),p=require('path');const d=fs.mkdtempSync(p.join(os.tmpdir(),'qa-baseline-'));fs.cpSync('course-api/tests',p.join(d,'tests'),{recursive:true});console.log(d.split(p.sep).join('/'))"
   ```

4. Record a content manifest of the whole project, with SHA-256 hashes of file contents, into `BASE/manifest.txt`. This command is the **snapshot command**; replace `<OUT>` with the output file path:

   ```
   node -e "const fs=require('fs'),p=require('path'),c=require('crypto');const skip=new Set(['node_modules','.git','coverage','.nyc_output','dist','build']);const out=[];(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=p.join(d,e.name);if(e.isDirectory()){if(!skip.has(e.name))w(f)}else if(e.isFile()){out.push(c.createHash('sha256').update(fs.readFileSync(f)).digest('hex')+'  '+f.split(p.sep).join('/'))}}})('.');out.sort((a,b)=>a.slice(66)<b.slice(66)?-1:1);fs.writeFileSync(process.argv[1],out.join('\n')+'\n');console.log(out.length+' files recorded')" "<OUT>"
   ```

   Run it with `<OUT>` set to `BASE/manifest.txt`. It covers every file in the project, including untracked files such as `course-api/package-lock.json`, and skips only `node_modules/`, `.git/`, and common generated folders (`coverage`, `.nyc_output`, `dist`, `build`). Stop if either command fails.
5. Load the project standards before delegating any analysis: invoke the `quality-assistant:quality-standards` skill with the Skill tool and read it. In Phases 2 and 4, pass the relevant standards from it (validation checklist, status codes and error shape, test conventions, "existing behavior vs. required source changes", accurate reporting) to the agents in their prompts. The agents have restricted tools and cannot load the skill themselves. The skill supplies standards only; it does not authorize any source change.

## Phase 2: Parallel analysis

Launch the two agents below **in parallel, in the same tool-call batch** (one message with two subagent calls). They are independent of each other.

- **`quality-assistant:code-reviewer`**: review the application source in `course-api/` (`server.js`, `routes/`, `db/`) for bugs, missing validation, error handling gaps, edge cases, and maintainability issues. Ask for findings grouped by severity with file paths, line references, explanations, and recommended fixes.
- **`quality-assistant:test-writer`**: run in **analysis mode**. State "analysis mode" explicitly in the prompt. Ask it to identify missing test scenarios for `course-api/` and to mark which scenarios need application source changes that do not exist yet.

Include the relevant standards from the skill in both prompts. Tell both agents that they must **not modify any files** in this phase.

**Wait for both agents to finish** and keep both complete reports before moving on. If one fails, say which one in the final report and continue only if the other report is enough to proceed. If neither produced a report, stop.

Then confirm that the analysis phase changed nothing: run the snapshot command with `<OUT>` set to `BASE/after-analysis.txt`, and run:

```
git diff --no-index --no-color --unified=0 "BASE/manifest.txt" "BASE/after-analysis.txt"
```

Any difference is a violation of the read-only rule. Report it and stop.

## Phase 3: Consolidation

Using only the two reports from Phase 2:

1. Combine the code review findings and the missing test scenarios, and **remove duplicates** (for example, the same missing validation reported by both agents).
2. Classify every scenario:
   - **Verifies existing behavior**: passes against the current implementation (for example, covering an existing `400` or `404` branch). These are candidates for Phase 4.
   - **Requires a source change**: expects behavior the code does not currently have (for example, rejecting an invalid email when the route accepts it). These are **not** implemented as tests.
3. Select the relevant, high-value scenarios from the first group for Phase 4. Prefer scenarios backed by a review finding or a clear coverage gap, and drop trivial or redundant ones.
4. Keep the second group as **follow-up recommendations**, each with the finding it relates to and the source change that would be needed. Never generate tests that are expected to fail against the current implementation.

If no scenario qualifies for Phase 4, skip Phase 4 and the test-specific checks of Phase 5 (steps 4 and 5), but still run the file verification (step 3), and go on to the final report.

## Phase 4: Dependent implementation

This phase depends on the Phase 3 output. Do not start it earlier.

Invoke **`quality-assistant:test-writer`** again in **implementation mode**. State "implementation mode" explicitly in the prompt. Pass it:

- the selected scenarios, each with route, scenario, and expected status and body;
- the relevant code review findings and analysis notes from both Phase 2 reports;
- the relevant testing standards from the `quality-assistant:quality-standards` skill;
- the constraints: only create or modify files inside `course-api/tests/`; preserve every existing test and keep it in its original order; add new tests as whole new `test(...)` blocks between or after existing ones, never inside an existing test; follow the existing `node:test` and `supertest` conventions; do not write tests for the "requires a source change" group.

Do **not** pass the follow-up recommendations as scenarios to implement. Keep the agent's summary of the files changed and tests added.

## Phase 5: Verification

1. Run `npm test --prefix course-api`. Record **tests, pass, fail, skipped, cancelled**.
2. Record the final manifest: run the snapshot command with `<OUT>` set to `BASE/final.txt`.
3. **Verify the whole project against the baseline** by comparing the manifests:

   ```
   git diff --no-index --no-color --unified=0 "BASE/manifest.txt" "BASE/final.txt"
   ```

   Every changed, added, or removed line names a file as `<hash>  <path>`. The only differences allowed are for paths that start with `course-api/tests/`. Any difference for another path is a violation. That covers application source, `package.json`, lockfiles (including a pre-existing untracked `course-api/package-lock.json`), config, docs, and files outside `course-api/` such as the plugin's own files. Also treat a deleted file anywhere as a violation. No output means nothing changed.
4. **Verify that the original tests are preserved**, by comparing the saved copy of the original tests with the current ones:

   ```
   git diff --no-index --no-color --unified=0 "BASE/tests" course-api/tests
   ```

   - Any line that starts with `-` (other than the `---` file header) means an original line was removed, changed, or reordered. That is a violation.
   - A deleted or renamed original test file is a violation.
   - Hunks that only add lines are allowed. For each one, read the final test file and confirm the added lines are whole new `test(...)` blocks placed between or after existing tests, not inside an existing test body.
   - Scan the added lines for `.skip`, `.only`, `todo`, `{ skip`, and `process.exit`. Report any match.
   - Confirm that every test name recorded in Phase 1 still appears in the new run, and that `tests` is now greater than the baseline by the number of tests the agent reported adding.
5. If any new test fails, report the failure output accurately. **Do not** weaken assertions, delete the test, or change application source to make it pass. Report which tests fail and why, and recommend what to do. You may call `quality-assistant:test-writer` once more to fix a test that is wrong (for example, a wrong expectation for current behavior), but only if the fix does not weaken what the test checks, and then repeat steps 1 to 4. If the failure shows a real bug, report it as a finding instead.
6. If any check in steps 3 or 4 fails, report it as a violation with the exact diff lines. Do not revert anything yourself, and leave `BASE` in place so the user can inspect it.
7. If verification passed, delete the baseline folder with `node -e "require('fs').rmSync(process.argv[1],{recursive:true,force:true})" "BASE"` (using the real path).

## Phase 6: Final report

Present one report with these sections:

1. **Code review findings**: grouped by severity (Critical, High, Medium, Low), with file paths, line references, and recommended fixes, from `quality-assistant:code-reviewer`.
2. **Missing test scenarios identified**: the consolidated list from Phase 3, split into "verifies existing behavior" and "requires a source change".
3. **Tests added and files modified**: the tests the agent added (name and what each verifies) and the list of files created or changed.
4. **Baseline vs. final test results**: a table with tests, pass, fail, skipped, and cancelled for Phase 1 and Phase 5.
5. **Verification**: the result of each check, stated separately: (a) the analysis phase changed no files; (b) no file outside `course-api/tests/` was created, deleted, or modified; (c) original test contents are preserved, with nothing removed, reordered, or weakened; (d) no skipped or `only` tests were introduced. Quote the diff lines for any violation, and say where `BASE` was left.
6. **Remaining issues and recommended follow-up actions**: failing tests, scenarios that need source changes, and unfixed findings, in priority order.
7. **Workflow completion**: state clearly whether each phase completed, and in particular:
   - whether the **parallel phase** (Phase 2) ran both agents together in one batch and both completed;
   - whether the **dependent sequential phase** (Phase 4) ran after consolidation and used the earlier reports;
   - whether the `quality-assistant:quality-standards` skill was loaded before the analysis phase;
   - any phase that was skipped, stopped, or only partly completed, and why.
