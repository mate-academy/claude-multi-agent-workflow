---
name: review-checklist
description: Code review checklist for Node and Express code. Use when reviewing a change, a route handler or a pull request.
---

# Review checklist

The project's own `CLAUDE.md` conventions take precedence over this list.

## Input validation
- Every field from `req.body`, `req.params` and `req.query` is checked for presence and type.
- Empty strings, whitespace, `null`, numbers, arrays and objects are handled on both create and update.
- A request with no body or a non-JSON content type does not crash the handler.
- Non-numeric ids are handled deliberately.

## Responses
- Bad input returns `400`, a missing record returns `404`, a created record returns `201`.
- Error bodies follow the project's error shape.
- Framework defaults are covered too: malformed JSON and unknown routes often skip that shape.
- No stack traces or internal details reach the client.

## Structure and data
- Data access goes through the project's data layer; routes hold no state of their own.
- Stored records cannot be changed by accident through a returned reference.
- Async errors are caught and passed to the error handler.

## Tests
- Each endpoint has a success case and one case for each error branch.
- Tests reset shared state and do not depend on run order.

## Reporting
Report only problems you can tie to a line of code and a concrete input.

| Severity | Meaning |
|---|---|
| High | Wrong data stored, crash, or data exposed |
| Medium | Wrong status code or response shape, broken convention |
| Low | Maintainability issue with no wrong behavior today |

For each finding give: severity, `file:line`, the problem, the input that triggers it, and a suggested fix.
