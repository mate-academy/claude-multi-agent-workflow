---
name: api-review
description: Checklist for reviewing or writing HTTP API route handlers, for Express and similar. Use when adding an endpoint, changing a route, or checking a route's validation and error responses.
---

# API route checklist

The project's own conventions (CLAUDE.md, README) win over this list.

## Input
- Every body field is checked for type, not only presence (`{"name": 123}` and `{"name": ""}` must be rejected where a string is required).
- A missing or non-JSON body does not crash the handler.
- Path ids are validated before use (`/users/abc`).

## Responses
- 400 for bad input, 404 for a missing record, 201 for a created one.
- All errors share one JSON shape.

## Structure
- Data access goes through the data layer; routes hold no state.

## Tests
- Each status code a route can return has a test.
- Tests reset shared state before each case.
