---
name: api-route-checklist
description: Use before adding or changing an Express route handler in this API, or when reviewing/testing one — a checklist of what a route needs (validation, error handling, status codes, response shape, test coverage) so new endpoints match the rest of the codebase.
---

# API route checklist

Apply this whenever you write, edit, review, or test a route handler under `routes/`.

A route is done only when it satisfies all of these:

1. **Input validation** — every value read from `req.body`, `req.params`, or `req.query` is checked (type, presence, format) before use. Reject bad input with `400` and a clear message; don't let it reach the DB layer unchecked.
2. **Error handling** — every async DB/IO call is wrapped so a rejection becomes an HTTP error response, not an unhandled rejection or a crashed process. Follow the error-handling pattern already used by sibling routes in the same file/folder — don't invent a new one.
3. **Status codes** — success and failure paths return the status code that matches REST convention and the rest of this API (e.g. `201` on create, `404` when a lookup misses, `400` on bad input, `200`/`204` otherwise). Check a neighboring route if unsure.
4. **Response shape** — the JSON body shape (field names, envelope or no envelope, error format) matches what sibling endpoints return. Inconsistent shapes break every client of this API the same way.
5. **Test coverage** — `tests/` has a case for the happy path and for each error/validation branch added above. If you changed behavior, update the test that covers it rather than leaving it to pass on stale assumptions.

When reviewing or writing tests, walk this list top to bottom and call out the first unmet item rather than a vague "looks fine" or "could be improved."
