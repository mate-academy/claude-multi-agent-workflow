---
name: api-endpoint
description: Use when adding, changing or removing an endpoint or route in an Express API, for example "add DELETE /users/:id" or "validate the POST body". Covers validation, data access, tests and API docs so none is left behind.
---

# Changing an API endpoint

Read the project's CLAUDE.md first. Its conventions win over this checklist.

1. **Route.** One file per resource in `routes/`. Mount a new resource in `server.js`.
2. **Data.** Read and write only through `db/store.js`. Add a store helper if one is missing; keep no state in the route.
3. **Validation.** Check the input in the route before it reaches the store: missing body, missing fields, wrong types, malformed ids.
4. **Responses.** `400` for bad input, `404` for a missing record, errors as `{ "error": "message" }`.
5. **Tests.** In `tests/`, cover the success case and every error status the endpoint can return. Reset the store between tests.
6. **Docs.** Update the endpoint's entry in `docs/api.md`: body, responses, status codes.
7. **Verify.** Run `npm test` and `npm run lint`. Report failures as they are.

For a broader check of the whole API, suggest `/code-quality:quality-check`.
