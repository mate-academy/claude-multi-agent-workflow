---
name: express-route-tests
description: How to write tests for Express routes with node:test and supertest - one test per response, clean state, and assertions that can fail. Use when adding, fixing or reviewing tests for an endpoint, or when someone asks to cover a 400 or a 404.
---

# Tests for Express routes

One test proves one response. An endpoint that can answer 200, 400 and 404 needs at least three.

## Write each test

1. **Name it after the request and the result**: `PUT /users/:id returns 400 when the body is empty`.
2. **Start clean.** Reset shared state in `test.beforeEach`, using the helper the project already has. A test must pass alone and in any order.
3. **Send the smallest request** that reaches the response. For a 400, break one thing and leave the rest valid.
4. **Assert the status first**, then the part of the body that proves the case: the `error` message for a failure, the changed field for an update.

```js
test('PUT /users/:id returns 400 when no field is given', async () => {
  const res = await request(app).put('/users/1').send({});
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'name or email is required');
});
```

## Check that it can fail

- A write needs a second look: after a PUT or a DELETE, read the record again and assert what is stored.
- For a rejected request, assert that nothing changed.
- Never assert only that a value exists when you know what it should be.

## When the code and the docs disagree

Do not write a test that locks in the wrong answer. Say which line disagrees with which doc, and leave the decision to the person.
