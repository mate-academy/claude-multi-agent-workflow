---
description: Review changed API routes and backfill tests for the bugs found
argument-hint: [route file or path, e.g. routes/orders.js]
---

Run the hardening workflow against: $ARGUMENTS (if nothing is given, use the currently changed/staged files).

Do this as a two-stage workflow:

**Stage 1 — parallel.** At the same time, in parallel:
- Launch the `api-reviewer` subagent to review the target route(s) for correctness and security issues.
- Launch the `test-writer` subagent to check existing test coverage for the same route(s) and add baseline tests for any untested happy-path/validation branches it finds, independent of whatever the reviewer turns up.

Wait for both to finish before moving on.

**Stage 2 — dependent.** This step depends on Stage 1's results, so only start it once both subagents above have returned:
- Take the `api-reviewer` findings. For each concrete bug it reported (not nits), launch the `test-writer` subagent again, this time telling it exactly what to cover: a regression test that reproduces the bad input/request from the finding and asserts the correct (fixed) behavior, so the bug can't silently come back once it's patched.
- If `api-reviewer` found nothing, skip this step and say so.

Finish by reporting: the reviewer's findings, which tests were added in Stage 1 (baseline coverage) and which were added in Stage 2 (regression tests tied to specific findings), and the final test run result.
