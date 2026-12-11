# NOTES

Design notes and verification record for the `code-quality` plugin.

## Purpose and installation

`code-quality` packages a multi-agent code quality workflow for Express APIs. One command, `/code-quality:quality-check`, reviews the API source, finds missing test coverage, writes the missing tests, and then runs `npm test` and `npm run lint`. The plugin is exercised against the example API in `course-api/`.

This repository is both the plugin and a marketplace (`code-quality-tools`) that lists it. To install it:

```
/plugin marketplace add Julia15031988/claude-multi-agent-workflow
/plugin install code-quality@code-quality-tools
```

The workflow targets `course-api/`, so run it from a checkout of this repository after `cd course-api && npm install`. Then start it with `/code-quality:quality-check`.

For local development, run `claude --plugin-dir .` from the repository root and use `/reload-plugins` after editing plugin files.

## Scoping decision: the two agents get different tools

The two agents do different kinds of work, so they have different permissions.

- **`code-reviewer`** has `tools: Read, Grep, Glob` and `model: sonnet`. Its job is to find problems, not to fix them, so it has no `Write`, `Edit` or `Bash`. A reviewer that cannot edit cannot "fix" the code under review and hide a bug, and its report stays an independent opinion. `sonnet` is enough for reading a small API and reasoning about validation and error handling, and it is cheaper and faster than a larger model for a task that reads many files.
- **`test-writer`** has `tools: Read, Grep, Glob, Write, Edit` and `model: sonnet`. It must create and change test files, so it gets `Write` and `Edit`. It deliberately has no `Bash`. It cannot run the tests, so it cannot report that tests passed. Its prompt also restricts it to `course-api/tests/`. Running `npm test` is left to the command, so the pass/fail numbers come from real output and not from the agent's claims.

The result is that the only agent that can write files can only write tests, and the only thing that runs commands is the orchestrating command.

## Orchestration decision: parallel analysis, sequential implementation

- **Stage 1 runs in parallel.** The review and the coverage analysis read the same files, but neither needs the other's output, and neither writes anything. They can run at the same time, which saves time and avoids any file conflict.
- **Stage 2 runs afterward, sequentially.** Test implementation depends on both Stage 1 results. The review findings say which behaviors are wrong, and the coverage gaps say which tests are missing. Together they tell the writer what to test. Starting it earlier would mean writing tests without that input. It is also the only stage that writes files, so running it alone avoids concurrent edits to `course-api/tests/`.
- **Stage 3 (`npm test`, `npm run lint`) runs after Stage 2**, by the command and not by an agent, because it needs the finished tests.

The command also loads the `express-testing` skill itself and passes the conventions into the Stage 2 prompt, because the subagent has no `Skill` tool.

## Verification results

What was actually run and observed:

- **Local plugin loading:** the plugin loaded with `claude --plugin-dir .`, and its components were reachable by their namespaced names.
- **Automatic skill activation:** `code-quality:express-testing` activated automatically during the workflow (Stage 2, when tests were being written).
- **Live `PostToolUse` hook on `Write`:** the `check-js.js` hook fired on a real `Write` to a `.js` file under `course-api/`.
- **Marketplace install from a fresh checkout:** `/plugin marketplace add` and `/plugin install code-quality@code-quality-tools` succeeded from a fresh checkout, and the workflow then ran end to end.
- **Static validation:** `node .github/scripts/validate-plugin.js` checks the manifest, agents, command, skill, hook and marketplace files.

### Marketplace workflow run

| Check | Result |
| --- | --- |
| Tests (`npm test`) | 42 total, **31 passed, 11 failed** |
| Lint (`npm run lint`) | passed |

**API failures versus plugin failures.** The 11 failing tests are assertion failures against the API's behavior. They are results about `course-api/`, not errors in the plugin. By design, the command reports failing tests as they are. It does not fix production code and does not weaken, skip or delete tests. The plugin itself ran every stage (parallel analysis, implementation, `npm test`, `npm run lint`, final report). No stage failed to start, no agent was unavailable, and no tool call was rejected. Lint passing shows the generated test files follow the project's lint rules.

### Limitations

- This was one run, on one machine (Windows). Agent output is not deterministic, so another run can produce a different number of tests and different failures.
- The counts above are for the marketplace run. This note does not break the 11 failures down test by test, and it does not claim that each one was traced to a specific review finding. Treat "the API is at fault" as the expected reading of those failures, not a fully confirmed root cause for each.
- The hook was observed on `Write`. It is configured for `Edit|Write`, but the `Edit` path was not separately exercised.
- `test-writer` cannot run tests, so the quality of its tests is judged only by the later `npm test` run.
- Automatic skill activation relies on the model choosing to load the skill, so it is observed behavior, not a guarantee.
