---
name: code-quality-standards
description: Code quality standards for JavaScript and Node projects. Use when writing, reviewing, or refactoring code, or when asked about conventions such as function length, naming, error handling, and test expectations.
---

# Code quality standards

Apply these when writing or judging code. Cite the rule name when you flag a violation.

## Rules
- **small-functions**: keep functions under 30 lines. Split longer ones into subfunctions with descriptive names.
- **clear-names**: names say what a thing is or does. No single-letter names outside short loops.
- **explicit-errors**: handle errors on every I/O or async path. Never swallow an error silently, and return meaningful HTTP status codes in API handlers.
- **validate-input**: validate request bodies, params, and query strings at the boundary before using them.
- **no-debug-leftovers**: remove `console.log` debugging and commented-out code before finishing.
- **tests-for-behavior**: every route or public function has tests for the success path, an error path, and an edge case.

## How to report
List each violation as `file:line - rule - short description`, most serious first. Prefer a concrete fix over general advice.
