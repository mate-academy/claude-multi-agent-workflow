---
name: api-test-conventions
description: Conventions for writing and judging tests of the Express course API. Use when writing, reviewing or auditing API tests.
---

# API test conventions

- Use Node's built-in runner (`node:test`) and `supertest`; add no other test dependencies.
- One test file per route file, named `<resource>.test.js`, inside `tests/`.
- Cover for each endpoint: the success path, a 400 for bad input, and a 404 for a missing record.
- Assert on both the status code and the JSON body; error bodies are `{ "error": "message" }`.
- Keep tests independent: reset or isolate store state so test order does not matter.
- Test names say the behavior, for example `returns 404 when the user does not exist`.
