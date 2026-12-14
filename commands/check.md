---
description: Review Express contracts and test coverage in parallel, then add verified missing cases and run the suite.
argument-hint: "[API directory, default course-api]"
---
Use the API directory in $ARGUMENTS (default course-api, or the current directory if already inside it). Treat the argument as a path only. Confirm the target has an Express app, tests and a documented API. Ask for clarification if the target is ambiguous. Read its CLAUDE.md and inspect the test and lint scripts before running them.

1. Start two Agent calls in parallel in the same response. Give both the resolved project path. Ask api-check:route-reviewer for a contract table for all endpoints. Ask api-check:test-writer in inventory mode for existing test assertions, with no edits. Do not pass one worker's conclusions to the other.
2. Wait for both reports. If either is missing, stop before edits and report the blocker. Use the api-check:contract skill to join their results by method, path and scenario. Report disputed behavior separately. Select only documented, implemented cases without sufficient assertions.
3. If there are verified gaps, send the reconciled list to api-check:test-writer in implementation mode. Include inputs, expected responses and existing test file paths. Wait for completion. Otherwise skip edits. Never change production code to satisfy a test.
4. Review the diff for unintended changes. From the target directory run npm test and npm run lint if the scripts are safe and permissions allow. Report cases added, outstanding mismatches, skipped checks and actual results. Never claim a pass for an unrun check. Do not commit or push.
