const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());

const ADA = { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' };

function assertJsonError(res, status) {
  assert.equal(res.status, status);
  assert.match(res.headers['content-type'], /application\/json/);
  assert.equal(typeof res.body.error, 'string');
}

test('GET /users returns the seeded list', async () => {
  const res = await request(app).get('/users');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.equal(res.body.length, 2);
});

test('GET /users/:id returns an existing user', async () => {
  const res = await request(app).get('/users/1');
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, ADA);
});

test('GET /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).get('/users/999');
  assert.equal(res.status, 404);
  assert.deepStrictEqual(res.body, { error: 'User not found' });
});

for (const path of ['/users/abc', '/users/1.0', '/users/1e0']) {
  test(`GET ${path} returns 400 for a non-canonical id`, async () => {
    const res = await request(app).get(path);
    assertJsonError(res, 400);
  });
}

test('POST /users creates a user', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  assert.equal(res.status, 201);
  assert.equal(res.body.name, 'Grace Hopper');
  assert.equal(res.body.email, 'grace@example.com');
  assert.ok(res.body.id);

  const fetched = await request(app).get(`/users/${res.body.id}`);
  assert.equal(fetched.status, 200);
  assert.deepStrictEqual(fetched.body, res.body);
});

test('POST /users assigns increasing ids', async () => {
  const first = await request(app)
    .post('/users')
    .send({ name: 'Grace', email: 'g@example.com' });
  const second = await request(app)
    .post('/users')
    .send({ name: 'Edsger', email: 'e@example.com' });
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.ok(second.body.id > first.body.id);
});

for (const [label, body] of [
  ['only a name', { name: 'Grace' }],
  ['only an email', { email: 'g@example.com' }],
  ['no body', undefined],
]) {
  test(`POST /users returns 400 with ${label}`, async () => {
    const res = await request(app).post('/users').send(body);
    assert.equal(res.status, 400);
    assert.deepStrictEqual(res.body, { error: 'name and email are required' });
  });
}

for (const body of [
  { name: 123, email: true },
  { name: { a: 1 }, email: ['x'] },
]) {
  test(`POST /users returns 400 for wrong types ${JSON.stringify(body)}`, async () => {
    const before = store.listUsers().length;
    const res = await request(app).post('/users').send(body);
    assertJsonError(res, 400);
    assert.equal(store.listUsers().length, before);
  });
}

test('POST /users returns a JSON 400 for malformed JSON', async () => {
  const res = await request(app)
    .post('/users')
    .set('Content-Type', 'application/json')
    .send('{bad');
  assertJsonError(res, 400);
});

test('PUT /users/:id updates an existing user', async () => {
  const res = await request(app).put('/users/1').send({ name: 'Ada L.' });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Ada L.');
  assert.equal(res.body.email, ADA.email);

  const fetched = await request(app).get('/users/1');
  assert.deepStrictEqual(fetched.body, { ...ADA, name: 'Ada L.' });
});

test('PUT /users/:id updates only the email', async () => {
  const expected = { ...ADA, email: 'new@example.com' };
  const res = await request(app).put('/users/1').send({ email: 'new@example.com' });
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, expected);

  const fetched = await request(app).get('/users/1');
  assert.deepStrictEqual(fetched.body, expected);
});

for (const [label, body] of [
  ['an empty object', {}],
  ['only unknown fields', { role: 'admin' }],
  ['an array', [{ name: 'x' }]],
  ['no body', undefined],
]) {
  test(`PUT /users/:id returns 400 with ${label}`, async () => {
    const res = await request(app).put('/users/1').send(body);
    assert.equal(res.status, 400);
    assert.deepStrictEqual(res.body, { error: 'name or email is required' });
  });
}

for (const body of [{ name: null }, { email: '' }, { name: 42 }]) {
  test(`PUT /users/:id returns 400 for ${JSON.stringify(body)}`, async () => {
    const res = await request(app).put('/users/1').send(body);
    assertJsonError(res, 400);

    const fetched = await request(app).get('/users/1');
    assert.deepStrictEqual(fetched.body, ADA);
  });
}

test('PUT /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).put('/users/999').send({ name: 'Nobody' });
  assert.equal(res.status, 404);
  assert.deepStrictEqual(res.body, { error: 'User not found' });
});

test('PUT /users/abc returns 400 for a non-canonical id', async () => {
  const res = await request(app).put('/users/abc').send({ name: 'X' });
  assertJsonError(res, 400);
});

test('unknown routes return a JSON 404', async () => {
  const res = await request(app).get('/nope');
  assertJsonError(res, 404);
});

test('GET /health reports status and uptime', async () => {
  const res = await request(app).get('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(typeof res.body.uptime, 'number');
});

test('store.listUsers() does not expose the internal array', () => {
  const before = store.listUsers().length;
  const list = store.listUsers();
  list.push({ id: 99 });
  try {
    assert.equal(store.listUsers().length, before);
  } finally {
    // Undo the push so a leaked array cannot affect other tests.
    list.pop();
  }
});

for (const email of ['plain', 'a@b', 'a b@example.com', '@example.com', 'a@example..com']) {
  test(`POST /users returns 400 for invalid email ${JSON.stringify(email)}`, async () => {
    const res = await request(app).post('/users').send({ name: 'Grace', email });
    assertJsonError(res, 400);
    assert.equal(store.listUsers().length, 2);
  });
}

test('DELETE /users/:id removes the user', async () => {
  const res = await request(app).delete('/users/1');
  assert.equal(res.status, 204);
  assert.equal((await request(app).get('/users/1')).status, 404);
  assert.equal(store.listUsers().length, 1);
});

test('DELETE /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).delete('/users/999');
  assertJsonError(res, 404);
});

for (const id of ['abc', '1.0', '1e0']) {
  test(`DELETE /users/${id} returns 400 and deletes nothing`, async () => {
    const res = await request(app).delete(`/users/${id}`);
    assertJsonError(res, 400);
    assert.equal(store.listUsers().length, 2);
  });
}
