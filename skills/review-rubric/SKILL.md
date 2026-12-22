---
name: review-rubric
description: Severity rubric and report format for code review in the course API. Use when reviewing code or classifying findings as High, Medium or Low.
---
# Review rubric

Use this to decide how serious a finding is and how to report it. Judge by the effect on users and data, not by how easy the fix is.

## Severity levels

### High: breaks or corrupts
The code crashes, returns wrong data, loses or corrupts data, or opens a security hole. Fix before merging.
- A route that throws on valid input (an unhandled exception, or a missing `return` after sending a response, which causes a double send).
- `PUT` or `POST` that writes unvalidated input into `db/store.js`.
- Data access that bypasses `db/store.js` and keeps state in the route file.
- Secrets, tokens or credentials committed to the repo.
- A wrong status code that hides a failure, such as `200` on an error path.

### Medium: likely bug or convention break
It works on the happy path but fails on a realistic edge case, or it breaks a project rule. Fix before merging unless there is a reason not to.
- Missing `400` for bad input, or missing `404` for a missing record.
- Error response not shaped `{ "error": "message" }`.
- `Number(req.params.id)` used without handling `NaN`.
- Default export where the project requires named exports.
- A new route file not mounted in `server.js`.
- New behavior with no test.

### Low: clarity and upkeep
No effect on behavior. Fix when convenient, and never block a merge on it.
- Vague names (`data`, `tmp`, `x`), dead code, unused imports.
- Duplicated logic that could be one helper.
- A comment that no longer matches the code.
- `docs/api.md` out of date after a route change.

## Rules for classifying
- If a finding fits two levels, choose the higher one.
- Report only problems in the changed code. Pre-existing issues go in a separate "Pre-existing" note, not in the counts.
- Do not report anything `npm run lint` already catches, except to say that lint fails.
- Be sure before using High. If you cannot say how it breaks, use Medium.

## Report format
Group findings under High, Medium and Low. Each finding is one line:

`path/to/file.js:42 — what is wrong. Fix: one-sentence fix.`

End with a count line: `High: 0 · Medium: 2 · Low: 1`

If there is nothing to report, write `No issues found` and list the files reviewed.
