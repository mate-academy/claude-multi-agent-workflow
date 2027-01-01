const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');
const store = require('../db/store');

test.beforeEach(() => store.reset());

const ada = { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' };
const alan = { id: 2, name: 'Alan Turing', email: 'alan@example.com' };

// Reads the data back through the API to show what was actually stored.
async function listUsers() {
  const res = await request(app).get('/users');
  assert.equal(res.status, 200);
  return res.body;
}

function assertJsonError(res) {
  assert.match(res.headers['content-type'], /application\/json/);
  assert.equal(typeof res.body.error, 'string');
}

test('GET /users returns the seeded list', async () => {
  const res = await request(app).get('/users');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.equal(res.body.length, 2);
  assert.deepStrictEqual(res.body, [ada, alan]);
});

test('GET /users/:id returns the matching user', async () => {
  const res = await request(app).get('/users/1');
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, ada);
});

test('GET /users/:id returns 404 for a missing user', async () => {
  const res = await request(app).get('/users/999');
  assert.equal(res.status, 404);
  assert.deepStrictEqual(res.body, { error: 'User not found' });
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
  assert.deepStrictEqual(res.body, { error: 'User not found' });
  assert.deepStrictEqual(await listUsers(), [ada, alan]);
});

// The status for a malformed id is not documented (400 or 404), so only the
// error class and shape are asserted.
test('GET /users/:id returns a JSON 4xx for a non-numeric id', async () => {
  const res = await request(app).get('/users/abc');
  assert.ok(res.status >= 400 && res.status < 500);
  assertJsonError(res);
});

test('PUT /users/:id returns a JSON 4xx for a non-numeric id', async () => {
  const res = await request(app).put('/users/abc').send({ name: 'Nobody' });
  assert.ok(res.status >= 400 && res.status < 500);
  assertJsonError(res);
  assert.deepStrictEqual(await listUsers(), [ada, alan]);
});

for (const id of ['-1', '1.5']) {
  test(`GET /users/:id returns a JSON 4xx for the id ${id}`, async () => {
    const res = await request(app).get(`/users/${id}`);
    assert.ok(res.status >= 400 && res.status < 500, `got ${res.status}`);
    assertJsonError(res);
  });
}

const incompleteUsers = [
  ['name is missing', { email: 'grace@example.com' }],
  ['email is missing', { name: 'Grace Hopper' }],
  ['there is no body', undefined],
  ['name is an empty string', { name: '', email: 'grace@example.com' }],
  ['email is an empty string', { name: 'Grace Hopper', email: '' }],
];

for (const [label, body] of incompleteUsers) {
  test(`POST /users returns 400 when ${label}`, async () => {
    const res = await request(app).post('/users').send(body);
    assert.equal(res.status, 400);
    assert.deepStrictEqual(res.body, { error: 'name and email are required' });
    assert.deepStrictEqual(await listUsers(), [ada, alan]);
  });
}

const falsyNonStrings = [
  ['name is 0', { name: 0, email: 'x@example.com' }],
  ['name is false', { name: false, email: 'x@example.com' }],
];

for (const [label, body] of falsyNonStrings) {
  test(`POST /users returns 400 when ${label}`, async () => {
    const res = await request(app).post('/users').send(body);
    assert.equal(res.status, 400);
    assertJsonError(res);
    assert.deepStrictEqual(await listUsers(), [ada, alan]);
  });
}

test('POST /users stores the user so it can be read back', async () => {
  const created = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  const expected = { id: 3, name: 'Grace Hopper', email: 'grace@example.com' };
  assert.equal(created.status, 201);
  assert.deepStrictEqual(created.body, expected);

  const res = await request(app).get('/users/3');
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, expected);
});

test('POST /users gives consecutive new users ids 3 and 4', async () => {
  const first = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  const second = await request(app)
    .post('/users')
    .send({ name: 'Edsger Dijkstra', email: 'edsger@example.com' });
  assert.equal(first.body.id, 3);
  assert.equal(second.body.id, 4);
});

test('POST /users ignores a client-supplied id and unknown fields', async () => {
  const res = await request(app)
    .post('/users')
    .send({ id: 1, name: 'Grace Hopper', email: 'grace@example.com', admin: true });
  const expected = { id: 3, name: 'Grace Hopper', email: 'grace@example.com' };
  assert.equal(res.status, 201);
  assert.deepStrictEqual(res.body, expected);
  assert.deepStrictEqual(await listUsers(), [ada, alan, expected]);
});

test('PUT /users/:id returns 400 for an empty object and changes nothing', async () => {
  const res = await request(app).put('/users/1').send({});
  assert.equal(res.status, 400);
  assert.deepStrictEqual(res.body, { error: 'name or email is required' });
  assert.deepStrictEqual(await listUsers(), [ada, alan]);
});

const updates = [
  ['only the name', { name: 'Ada King' }],
  ['only the email', { email: 'countess@example.com' }],
  ['both name and email', { name: 'Ada King', email: 'countess@example.com' }],
];

for (const [label, body] of updates) {
  test(`PUT /users/:id saves a change to ${label}`, async () => {
    const res = await request(app).put('/users/1').send(body);
    const expected = { ...ada, ...body };
    assert.equal(res.status, 200);
    assert.deepStrictEqual(res.body, expected);
    assert.deepStrictEqual(await listUsers(), [expected, alan]);
  });
}

test('PUT /users/:id ignores a client-supplied id and unknown fields', async () => {
  const res = await request(app)
    .put('/users/1')
    .send({ id: 99, name: 'Ada King', admin: true });
  const expected = { ...ada, name: 'Ada King' };
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, expected);
  assert.deepStrictEqual(await listUsers(), [expected, alan]);
});

// Regression tests for input validation, ids and JSON error responses.

const badUpdates = [
  ['an empty name', { name: '' }],
  ['a null name', { name: null }],
  ['an object as email', { email: { a: 1 } }],
  ['an empty email', { email: '' }],
  ['a number as name', { name: 123 }],
  ['a blank email', { email: '   ' }],
];

for (const [label, body] of badUpdates) {
  test(
    `PUT /users/:id returns 400 for ${label} and changes nothing`,
    async () => {
      const res = await request(app).put('/users/1').send(body);
      assert.equal(res.status, 400);
      assertJsonError(res);
      assert.deepStrictEqual(await listUsers(), [ada, alan]);
    },
  );
}

const badNewUsers = [
  ['name and email are not strings', { name: 123, email: true }],
  ['name is blank', { name: '   ', email: 'x@example.com' }],
  ['email is blank', { name: 'X', email: '   ' }],
];

for (const [label, body] of badNewUsers) {
  test(
    `POST /users returns 400 when ${label}`,
    async () => {
      const res = await request(app).post('/users').send(body);
      assert.equal(res.status, 400);
      assertJsonError(res);
      assert.deepStrictEqual(await listUsers(), [ada, alan]);
    },
  );
}

test(
  'POST /users returns a JSON 400 for malformed JSON',
  async () => {
    const res = await request(app)
      .post('/users')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    assert.equal(res.status, 400);
    assertJsonError(res);
  },
);

test(
  'GET /nope returns a JSON 404 for an unmatched route',
  async () => {
    const res = await request(app).get('/nope');
    assert.equal(res.status, 404);
    assertJsonError(res);
  },
);

test(
  'GET /users/:id returns a 4xx for a hexadecimal id',
  async () => {
    const res = await request(app).get('/users/0x1');
    assert.ok(res.status >= 400 && res.status < 500, `got ${res.status}`);
    assertJsonError(res);
  },
);

test(
  'PUT /users/:id returns a JSON 400 for malformed JSON and changes nothing',
  async () => {
    const res = await request(app)
      .put('/users/1')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    assert.equal(res.status, 400);
    assertJsonError(res);
    assert.deepStrictEqual(await listUsers(), [ada, alan]);
  },
);

test(
  'POST /users returns a JSON 413 for a body over 100 kB and stores nothing',
  async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'x'.repeat(101 * 1024), email: 'x@example.com' });
    assert.equal(res.status, 413);
    assertJsonError(res);
    assert.deepStrictEqual(await listUsers(), [ada, alan]);
  },
);

test(
  'PUT /users/:id returns a JSON 4xx for a hexadecimal id and changes nothing',
  async () => {
    const res = await request(app).put('/users/0x1').send({ name: 'X' });
    assert.ok(res.status >= 400 && res.status < 500, `got ${res.status}`);
    assertJsonError(res);
    assert.deepStrictEqual(await listUsers(), [ada, alan]);
  },
);

test(
  'DELETE /users/:id returns a JSON 404 and changes nothing',
  async () => {
    const res = await request(app).delete('/users/1');
    assert.equal(res.status, 404);
    assertJsonError(res);
    assert.deepStrictEqual(await listUsers(), [ada, alan]);
  },
);
