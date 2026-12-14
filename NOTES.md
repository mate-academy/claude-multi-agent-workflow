# Design notes

API Check turns a documented Express response into a testable case. Install it in Claude Code with `/plugin marketplace add Lianahryb/claude-multi-agent-workflow` followed by `/plugin install api-check@liana-tools`. Reload with `/reload-plugins`, then run `/api-check:check course-api` from this checkout.

## Why the tools differ

The Sonnet reviewer follows requests through router mounts, handlers and storage. It needs only Read, Grep and Glob to compare that behavior with the API reference. The Haiku worker handles the narrower task of finding assertions and adapting existing test patterns. It gets Edit but no Write or Bash. The instruction to edit only existing test files is a workflow rule, not a filesystem sandbox.

## Why the order matters

The reviewer and the inventory pass read different evidence. Neither needs the other's conclusions, so both start together. No edits happen until both finish. The coordinator matches cases by method, path and input condition, then sends only agreed gaps to the writer. Running tests earlier would miss the newly added assertions.

For example, the supplied suite covers a successful POST /users. The reference and handler also agree that a missing email returns 400. A useful additional test sends only a name and checks both the status and the JSON error string. If documentation and implementation disagree, the workflow reports the discrepancy instead of turning it into a permanent expectation.
