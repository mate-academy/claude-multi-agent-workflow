---
name: review-checklist
description: The checklist for reviewing an Express API route — validation, status codes, error shape, id handling, store-only data access. Use when reviewing or writing an API route, or when deciding whether a review finding is real.
---

# Express API review checklist

There are two kinds of checks. Keep them apart in a review:

- **Request checks (A)** — a single HTTP request shows the problem. Each finding gets the request, what the API returns now, and what it should return. Only these go to the test writer.
- **Code checks (B)** — you see the problem only by reading the code: module boundaries, conventions, how routes are mounted, in-process risks. No request can show them, so report them as code findings without a request.

## A · Request checks

### Input
- Are required body fields checked? Missing or empty → **400** with `{ "error": "..." }`.
- Are types checked? A number where a string is expected (or the other way round) → **400**.
- Are path ids parsed and checked? `Number("abc")` is `NaN` — a non-numeric id should give **400** (or **404**), never a crash or a wrong record.
- Does a malformed JSON body give **400** with the JSON error shape, not the framework's default HTML page?

### Responses
- Create → **201** with the new record. Read / update → **200**. Missing record → **404**.
- Every error body has the same shape: `{ "error": "message" }`.
- No stack traces, file paths or internal fields in any response.

### Data rules a request can break
- Can a request create duplicates that should be unique (e.g. the same e-mail twice)? Note it, with the request that shows it.

## B · Code checks

### Conventions
- Read the project's `CLAUDE.md` first: its conventions win over this list.
- One route file per resource, mounted in `server.js` under its base path.

### Module boundaries
- All reads and writes go through the store module (e.g. `db/store.js`); routes hold no state.
- Does a store function return its own internal object or array? An HTTP caller only gets a serialized copy, so this is **not** an API finding. It is an **in-process** risk: other code in the same process (a route, a test, a future module) could change stored data by changing the returned value. Report it as a code finding, **low**, unless a route actually changes that value.

## Severity
- **high** — wrong data stored, a crash, or a wrong status on a normal request.
- **medium** — missing validation or a leak that needs an unusual request.
- **low** — inconsistency or in-process risk with no wrong behaviour seen through the API.
