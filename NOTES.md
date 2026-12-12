# Capstone notes

Course API Quality reviews Express API behavior, coordinates targeted regression tests, and checks the result with tests and lint.

## Install and run

From the project checkout, register and install the catalog for this local course project only:

```powershell
claude plugin marketplace add 'scottpelzel-dot/claude-multi-agent-workflow#lesson-59/local-capstone' --scope local
claude plugin install 'course-api-quality@kodree-local-practice' --scope local
claude
```

Then run `/course-api-quality:review-and-test GET /users/999 should return 404 with a JSON error body`. For an inline run without installing, use `claude --plugin-dir .` from the checkout and invoke the same command.

## Decisions

- Scope: the reviewer can only read and search. The writer uses file tools only for the assigned fixture test. No production code or dependencies changed in these demos.
- Orchestration: review and test writing use an already documented contract and run in parallel. The coordinator waits for both agents before inspecting the diff and running the API suite and lint. The syntax advisory is nonblocking and does not execute the test itself.

## Observed verification, December 10, 2026

- **Marketplace:** Installed v0.1.0 from the pushed branch at the submitted baseline, `42d1e4c`, using local scope. In a fresh Claude Code 2.1.340 session without `--plugin-dir`, startup resolved the cached marketplace copy. The namespaced command ran both agents in parallel and added a missing-email POST test. Six tests passed; lint passed.
- **Inline:** In Claude Code 2.1.340, started with `--plugin-dir .`. The namespaced command launched the two specialized agents in parallel. After a one-time approval for the test edit, the writer added a missing-user GET response-body test. The coordinator waited for both agents, inspected the diff, and ran the suite and lint. All seven tests and lint passed.
- **Hook and skill boundaries:** A direct hook replay passed six cases, including the advisory on invalid syntax and silence on a valid edit. A separate live inline session invoked `course-api-quality:api-contract-check` directly and applied the checklist to the missing-user GET route. Claude blocked the disposable test-file Write before execution, so the live post-edit advisory remains unverified. No claim of a full live component check is made. An unrelated user-level stop hook reported a missing Python executable; it did not prevent this fixture run.

## Follow-up verification, December 12, 2026

Claude Code 2.1.345 loaded the inline plugin. The Skill tool successfully invoked course-api-quality:api-contract-check and used its checklist to verify the missing-user GET route: 404, JSON error body, and store-backed lookup. The headless attempt to create the disposable test failed its file permission check, so the live post-edit event remains unverified. The standalone valid/invalid hook replay is documented above; no fixture or application code was changed in this follow-up.
