---
description: Run the asked work as a scoped workflow — check in parallel, then write the agreed slice.
---
Run the asked work as a scoped implementation. The included API under `course-api/` is the usual target when the request is about this repo's sample app.

## Parallel

Launch both of these at the same time. They do not wait for each other.

- Launch the `scope-checker` subagent on the user's request: what was asked, what in the tree matches, what is out of scope.
- Launch a second `scope-checker` on the tests and nearby files that relate to that request, independent of the first pass.

## Dependent

Wait until both reports are back.

Launch the `slice-writer` subagent with both reports. It may edit only files both reports agree are in scope. Do not commit. Do not push.

## Return

A short summary of what was in scope, what changed, and what was left for the human.
