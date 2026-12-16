---
name: review-checklist
description: The checklist for reviewing an Express API route — validation, status codes, error shape, id handling, store-only data access. Use when reviewing or writing an API route, or when deciding whether a review finding is real.
---

# Express API review checklist

Use these points in order. Each one is a question that a single request to the API can answer.

## 1 · Input
- Are required body fields checked? Missing or empty → **400** with `{ "error": "..." }`.
- Are types checked? A number where a string is expected (or the other way round) → **400**.
- Are path ids parsed and checked? `Number("abc")` is `NaN` — a non-numeric id should give **400** (or **404**), never a crash or a wrong record.

## 2 · Responses
- Create → **201** with the new record. Read / update → **200**. Missing record → **404**.
- Every error body has the same shape: `{ "error": "message" }`.
- No stack traces, file paths or internal fields in any response.

## 3 · Data
- All reads and writes go through the store module (e.g. `db/store.js`); routes hold no state.
- Does the route return the store's own object or array? Then a caller can change stored data by accident — note it as a **medium** finding.
- Can a request create duplicates that should be unique (e.g. the same e-mail twice)? Note it, with the request that shows it.

## 4 · Conventions
- Read the project's `CLAUDE.md` first: its conventions win over this list.
- One route file per resource, mounted in `server.js`.

## Severity
- **high** — wrong data stored, a crash, or a wrong status on a normal request.
- **medium** — missing validation or a leak that needs an unusual request.
- **low** — inconsistency (message wording, missing comment) with no wrong behaviour.
