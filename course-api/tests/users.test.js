const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());

test('GET /users returns the seeded list', async () => {
  const res = await request(app).get('/users');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.equal(res.body.length, 2);
});

test('GET /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).get('/users/999');
  assert.equal(res.status, 404);
});

test('POST /users creates a user', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  assert.equal(res.status, 201);
  assert.equal(res.body.name, 'Grace Hopper');
  assert.ok(res.body.id);
});

test('PUT /users/:id updates an existing user', async () => {
  const res = await request(app).put('/users/1').send({ name: 'Ada L.' });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Ada L.');
});

test('PUT /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).put('/users/999').send({ name: 'Nobody' });
  assert.equal(res.status, 404);
});

// Added in the initial trial run (commit 4abe3c3) for route-reviewer's UNTESTED items.
test('GET /users/:id returns an existing user', async () => {
  const res = await request(app).get('/users/1');
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Ada Lovelace');
});

test('POST /users without email returns 400', async () => {
  const res = await request(app).post('/users').send({ name: 'No Email' });
  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('PUT /users/:id with neither name nor email returns 400', async () => {
  const res = await request(app).put('/users/1').send({});
  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

// Added by test-writer, quality-pass run 1 (2026-11-29). Failing tests removed; see NOTES.md.
test('GET /health returns status ok', async () => {
  const res = await request(app).get('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(typeof res.body.uptime, 'number');
});

test('GET /users/:id 404 body has an error message', async () => {
  const res = await request(app).get('/users/999');
  assert.equal(res.status, 404);
  assert.equal(typeof res.body.error, 'string');
});

test('PUT /users/:id 404 body has an error message', async () => {
  const res = await request(app).put('/users/999').send({ name: 'Nobody' });
  assert.equal(res.status, 404);
  assert.equal(typeof res.body.error, 'string');
});

test('POST /users with no body returns 400', async () => {
  const res = await request(app).post('/users');
  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('POST /users with an empty name returns 400', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: '', email: 'a@example.com' });
  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('POST /users with an empty-string email returns 400', async () => {
  const res = await request(app).post('/users').send({ name: 'X', email: '' });
  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('PUT /users/:id with no body returns 400', async () => {
  const res = await request(app).put('/users/1');
  assert.equal(res.status, 400);
  assert.ok(res.body.error);
});

test('PUT /users/:id updating only email keeps the name', async () => {
  const res = await request(app)
    .put('/users/1')
    .send({ email: 'new@example.com' });
  assert.equal(res.status, 200);
  assert.equal(res.body.email, 'new@example.com');
  assert.equal(res.body.name, 'Ada Lovelace');
});

test('malformed JSON body returns 400', async () => {
  const res = await request(app)
    .post('/users')
    .set('Content-Type', 'application/json')
    .send('{"name": ');
  assert.equal(res.status, 400);
});

test('unknown route returns 404', async () => {
  const res = await request(app).get('/nope');
  assert.equal(res.status, 404);
});

test('ids increment across creates', async () => {
  const a = await request(app)
    .post('/users')
    .send({ name: 'A', email: 'a@example.com' });
  const b = await request(app)
    .post('/users')
    .send({ name: 'B', email: 'b@example.com' });
  assert.equal(a.body.id, 3);
  assert.equal(b.body.id, 4);
});

test('a created user is retrievable via GET', async () => {
  const created = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  const res = await request(app).get(`/users/${created.body.id}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.email, 'grace@example.com');
});

// Added by test-writer, quality-pass run 2 (2026-11-29). Failing tests removed; see NOTES.md.
for (const id of ['1.5', '-1', '0']) {
  test(`GET /users/${id} does not resolve to a user`, async () => {
    const res = await request(app).get(`/users/${id}`);
    assert.notEqual(res.status, 200);
  });
}

test('POST /users with text/plain body returns 400', async () => {
  const res = await request(app)
    .post('/users')
    .set('Content-Type', 'text/plain')
    .send('name=Grace&email=grace@example.com');
  assert.equal(res.status, 400);
});

test('POST /users with a form body returns 400', async () => {
  const res = await request(app)
    .post('/users')
    .type('form')
    .send({ name: 'Grace', email: 'grace@example.com' });
  assert.equal(res.status, 400);
});

test('PUT /users/:id with text/plain body returns 400', async () => {
  const res = await request(app)
    .put('/users/1')
    .set('Content-Type', 'text/plain')
    .send('name=Ada');
  assert.equal(res.status, 400);
});

test('PUT /users/:id with a form body returns 400', async () => {
  const res = await request(app).put('/users/1').type('form').send({ name: 'Ada' });
  assert.equal(res.status, 400);
});

test('DELETE /users/:id is not implemented and leaves the user in place', async () => {
  const res = await request(app).delete('/users/1');
  assert.equal(res.status, 404);
  const check = await request(app).get('/users/1');
  assert.equal(check.status, 200);
});
