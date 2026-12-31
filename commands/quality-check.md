---
description: Review code and find test gaps in parallel, then write the missing tests and report the results
argument-hint: "[path to check, e.g. course-api]"
---

Run a code quality workflow on this scope: $ARGUMENTS

If no scope is given above, use the source files of the project in the current directory. If the scope does not exist, say so and stop.

You are the coordinator. Leave the reviewing and the test writing to the subagents, and do not edit any files yourself.

## Step 1: Review and find gaps (in parallel)

Start both of these subagents at the same time, in a single message. Neither needs the other's result.

- `code-quality:code-reviewer`: review the scope for bugs, validation problems, and broken conventions.
- `code-quality:test-gap-finder`: list the behaviours in the scope that have no test.

Give each one the exact scope path, because they cannot see this conversation.

## Step 2: Write the tests (only after step 1)

Wait until both subagents have returned their full reports. Do not start this step with only one of them.

If a subagent failed, retry it once. If it fails again, continue with the report you have and say so in the final report. If both failed, stop and report that.

Then start `code-quality:test-writer` once. Put these in its prompt, since it cannot see the reports:

- the scope path
- the high and medium priority gaps from `test-gap-finder`
- the high and medium severity findings from `code-reviewer`, with their locations and triggers, so that each bug gets a test showing the correct behaviour

If there are no such gaps or findings, skip this step and say why.

## Step 3: Report (only after step 2)

Combine the results into one short report:

1. **Verdict**: one sentence on the state of the code
2. **Findings**: the reviewer's findings, most severe first, with locations. Note which ones now have a test.
3. **Tests added**: the test names, and the pass, fail, and todo counts from the test writer's real run
4. **Next steps**: the source fixes that need the user's decision

Do not fix the source code. Offer to, and let the user choose.
