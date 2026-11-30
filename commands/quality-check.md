---
description: Review code, run tests and lint in parallel, then write tests for the findings
argument-hint: "[path]"
disable-model-invocation: true
---

Run a quality check on: $ARGUMENTS

If no path is given above, check the whole repository

## 1. Resolve the target

The project directory is the directory with a `package.json` that contains the target, or that sits inside it. Ignore `node_modules`. If there are several, ask which one to check

## 2. Parallel step

Start all four of these together, in a single message:

- the `code-quality:code-reviewer` agent, with the project directory, the target path and the focus "bugs, input validation, error handling and project conventions"
- a second `code-quality:code-reviewer` agent, with the same directory and target and the focus "missing test coverage"
- the project's test script (`npm test`), run by you in the project directory
- the project's lint script (`npm run lint`), run by you in the project directory

If a script or the dependencies are missing, report that check as "not run" and install nothing

Wait until all four have finished before going on

## 3. Dependent step

Merge the two lists of findings, drop duplicates and renumber them. Then start the `code-quality:test-writer` agent. It cannot see anything the reviewers saw, so put all of this in its prompt:

- the project directory and the test command
- every testable finding in full
- the output of any failing test or lint run

Do not give it instructions that override its own rules. A test for a current bug stays marked as expected to fail (`todo`), so the suite stays green

Skip this step if no finding is testable or the project has no tests

If the test writer cannot write the files, report that and do not write the tests yourself

## 4. Verify

After the test writer returns, run the tests and lint again. If a new test fails because the test itself is wrong, send the output back to the test writer once

## 5. Report

- the findings, highest severity first
- the tests added and which finding each one covers
- test and lint results before and after
- anything not covered or not run

Do not fix source files and do not commit
