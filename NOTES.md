# Capstone notes

Course API Quality checks an Express route and adds focused regression coverage. Use `claude --plugin-dir .` from the repository for an optional one-session load without changing installed plugins. The included marketplace catalog points at this same directory; no marketplace was registered or published.

Scope decision: contract-reviewer can only Read/Grep/Glob. It needs enough context to evaluate the documented contract and implementation, but no write or shell ability. contract-test-writer can edit only for its assigned test work and is not granted Bash. The coordinator checks the diff and runs only the requested test and lint commands after both outputs arrive.

Orchestration decision: reviewing unchanged application source and adding coverage for an already specified contract can run in parallel. Resolving their findings and running the gate must wait because the test writer's edits are part of the input. The hook only checks JavaScript syntax inside the fixture's tests directory; it neither executes the edited test nor edits it.

Verification boundaries: local course validator, Claude manifest/catalog validator, hook replay, API tests and lint are suitable offline checks. A live Claude orchestration run and marketplace installation were not part of this local delivery; both are future opt-in steps. No model calls were used.
