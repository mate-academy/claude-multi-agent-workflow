---
name: convention-check
description: Check Express route and data-access code against the course API's conventions (one route file per resource, store-only data access, 400/404 validation, JSON error shape). Use when the user asks whether code follows the project conventions, when adding or changing a route, or when reviewing a PR that touches routes/ or db/.
---

# Convention check

Use this skill to verify code in `course-api/` against the conventions written in `course-api/CLAUDE.md`. Read that file first; it is the source of truth.

## Checklist

Go through each item and mark it pass, fail (with `file:line`), or not applicable.

1. **One route file per resource.** Each file in `routes/` covers one resource and exports an Express router.
2. **Mounted in `server.js`.** Every router is mounted under its base path with `app.use`.
3. **No state in routes.** Route files hold no module-level arrays, objects, or counters that store data. Grep for `let ` and `const .* = \[` at the top of each route file.
4. **Data access through `db/store.js`.** Route files read and write only through the store. Grep `routes/` for direct data structures.
5. **Input validated in the route.** Bad input returns `400`. Check every `POST` and `PUT` handler.
6. **Missing records return `404`.** Every handler that looks up an id returns `404` when nothing is found.
7. **Error shape.** Every error response body is `{ "error": "<message>" }`. Grep for `status(4` and `status(5` and check the body that follows.

## How to report

Return the checklist with a pass or fail for each item. For each fail, give the `file:line`, the rule, and the smallest fix. Do not edit files unless the user asks for the fixes.

## Running the project's own checks

After the convention check, run the project's tests and lint from `course-api/`: `npm test` and `npm run lint`. Report their results alongside the checklist.
