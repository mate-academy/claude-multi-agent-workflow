---
name: qa-checklist
description: Checklist for reviewing code and judging test coverage. Use when reviewing changes, deciding what to test, or checking the results of a QA run.
---

# QA checklist

Read the project's CLAUDE.md first. Its conventions come before this list.

## Code
- Is every input checked before it is used (missing, empty, wrong type)?
- Do error cases return the right status code and error format?
- Is a missing record handled?
- Does the code follow the project's layers, such as reading data only through its data helper?

## Tests
For each behaviour, check there is a test for:
- the normal case
- each rejected input
- the "not found" case

Each test should check the result, not only that nothing crashed, and should not depend on another test running first.

## Rules
- Report only what you confirmed in the code.
- Never weaken or delete a test to make it pass.
- A test that fails because of a real bug is a finding. Report it.
