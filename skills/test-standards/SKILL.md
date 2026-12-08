---
name: test-standards
description: Rules for writing tests worth keeping. Use when writing, reviewing or fixing tests, adding coverage, or reproducing a bug with a test.
---

# Test standards

**A test is worth keeping if it would fail when the behaviour breaks.**

- Test behaviour through the public interface: HTTP request and response, exported function, CLI output. Not private helpers or call counts.
- Match the project's runner, file layout, naming and helpers. Do not introduce a second test framework.
- One behaviour per test. Name it after the behaviour: `PUT /users/:id rejects a null name`.
- Assert the specific result: exact status, value, error shape. `assert.ok(response)` proves nothing.
- Each test sets up its own state and passes alone and in any order.
- No real network, clock or random values; control them.
- Mock only what you cannot run locally.

## What to cover, in order

1. The main success path.
2. Invalid input: missing, `null`, empty, wrong type.
3. Boundaries: zero, one, maximum, duplicates, not found.
4. Failure of a dependency.
5. Any bug that has already happened.

## Reproducing a bug

Write the test for the correct behaviour first and watch it fail. Read the failure: it must fail because of the bug, not a typo or setup error. After the fix it must pass without being edited.

## Never

- Change an assertion to match wrong output.
- Delete or skip a test to turn the suite green.
- Report a result you did not see.
