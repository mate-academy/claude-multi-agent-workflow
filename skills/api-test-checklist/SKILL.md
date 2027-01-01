---
name: api-test-checklist
description: Checklist of the cases an HTTP API route needs tests for, including success, validation, missing records, and side effects. Use when writing, extending, or reviewing tests for API routes or endpoints.
---

# API test checklist

Go through the list for each route. Skip what does not apply, and do not write two tests that prove the same thing.

## Every route

- **Success:** the status code and the parts of the body a client depends on
- **Error shape:** errors match the project's documented format, not only the status code

## Routes with a parameter, such as `/users/:id`

- A record that exists
- A well-formed id with no record
- A malformed id, such as `abc`

## Routes with a body (POST, PUT, PATCH)

- Each required field missing, one at a time
- Empty strings and wrong types
- Malformed JSON
- Partial updates leave the other fields unchanged
- Unknown or protected fields, such as `id`, cannot be set by the client

## Routes that change data

- Read the data back to prove that the change was saved
- A rejected request changes nothing

## Test quality

- Each test resets its own state and passes when run alone
- The name states the route and the expected result, such as `PUT /users/:id returns 404 for a missing user`
- Expected results come from the documentation or conventions. If the code disagrees with them, report a bug rather than adjusting the test.
