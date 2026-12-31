---
name: express-route-checklist
description: Checklist for adding or changing an Express API route so that validation, status codes, tests, and docs stay consistent. Use when creating a new endpoint, editing a file in routes/, or checking whether a route is finished.
---

# Express route checklist

Read the project's `CLAUDE.md` and one existing route first. If they disagree with this checklist, follow the project.

## Structure

- Keep one route file per resource, mounted in the entry file under its base path.
- Go through the data helper for all reads and writes. Routes hold no state.

## Input

- Check that each field is present, and also that it has the right type and is not blank. `if (!name)` lets `123` and `"   "` through.
- On updates, validate every field that was sent. `undefined` means "not sent", while `null` and `""` are values that need rejecting.
- Validate before changing any data, so a bad request never leaves a partial update.

## Responses

| Case | Status |
| --- | --- |
| Read or update worked | `200` |
| Record created | `201` |
| Bad input | `400` |
| Record not found | `404` |

Send errors as JSON in one shape: `{ "error": "message" }`. This includes malformed JSON bodies, which Express answers with an HTML page unless the app has an error handler.

## Before calling it done

1. Every success response and every error branch has a test.
2. The API docs match the new behaviour.
3. The project's test and lint commands pass. Run them, and report the real output.
