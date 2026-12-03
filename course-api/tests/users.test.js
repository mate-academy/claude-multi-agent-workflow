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

test('GET /users/:id returns the seeded user', async () => {
  const res = await request(app).get('/users/1');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    id: 1,
    name: 'Ada Lovelace',
    email: 'ada@example.com',
  });
});

test('GET /users/:id returns an error body for a missing user', async () => {
  const res = await request(app).get('/users/999');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('POST /users returns 400 for an empty body', async () => {
  const res = await request(app).post('/users').send({});
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
});

test('POST /users returns 400 when email is missing', async () => {
  const res = await request(app).post('/users').send({ name: 'Grace Hopper' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
});

test('POST /users returns 400 when name is missing', async () => {
  const res = await request(app)
    .post('/users')
    .send({ email: 'grace@example.com' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
});

test('POST /users returns 400 for an empty name', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: '', email: 'grace@example.com' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
});

test('POST /users returns 400 for an empty email', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: '' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
});

test('POST /users returns 400 for a null name', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: null, email: 'grace@example.com' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
});

test('POST /users returns 400 for a name of 0', async () => {
  const res = await request(app)
    .post('/users')
    .send({ name: 0, email: 'grace@example.com' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
});

test('POST /users returns 400 for a JSON array body', async () => {
  const res = await request(app).post('/users').send([]);
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
});

test('PUT /users/:id returns 400 for an empty body', async () => {
  const res = await request(app).put('/users/1').send({});
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name or email is required' });
});

test('PUT /users/:id returns 400 when only unknown fields are sent', async () => {
  const res = await request(app).put('/users/1').send({ foo: 1 });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name or email is required' });
});

test('PUT /users/:id validates the body before looking up the user', async () => {
  const res = await request(app).put('/users/999').send({});
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name or email is required' });
});

test('PUT /users/:id returns an error body for a missing user', async () => {
  const res = await request(app).put('/users/999').send({ name: 'Nobody' });
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('POST /users persists the new user and increments ids', async () => {
  const created = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  assert.equal(created.status, 201);
  assert.equal(created.body.id, 3);

  const fetched = await request(app).get('/users/3');
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.name, 'Grace Hopper');
  assert.equal(fetched.body.email, 'grace@example.com');

  const list = await request(app).get('/users');
  assert.equal(list.body.length, 3);

  const second = await request(app)
    .post('/users')
    .send({ name: 'Linus Torvalds', email: 'linus@example.com' });
  assert.equal(second.status, 201);
  assert.equal(second.body.id, 4);
});

test('POST /users ignores client-supplied id and extra fields', async () => {
  const res = await request(app).post('/users').send({
    id: 99,
    name: 'Grace Hopper',
    email: 'grace@example.com',
    role: 'admin',
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.id, 3);
  assert.equal(res.body.role, undefined);
  assert.deepEqual(Object.keys(res.body), ['id', 'name', 'email']);
});

test('POST /users does not add a user when validation fails', async () => {
  const bad = await request(app).post('/users').send({ name: 'Grace Hopper' });
  assert.equal(bad.status, 400);

  const list = await request(app).get('/users');
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);
});

test('PUT /users/:id updates only the email and persists it', async () => {
  const res = await request(app)
    .put('/users/1')
    .send({ email: 'new@example.com' });
  assert.equal(res.status, 200);
  assert.equal(res.body.email, 'new@example.com');
  assert.equal(res.body.name, 'Ada Lovelace');

  const fetched = await request(app).get('/users/1');
  assert.equal(fetched.body.email, 'new@example.com');
  assert.equal(fetched.body.name, 'Ada Lovelace');

  const other = await request(app).get('/users/2');
  assert.deepEqual(other.body, {
    id: 2,
    name: 'Alan Turing',
    email: 'alan@example.com',
  });
});

test('PUT /users/:id leaves the user unchanged when validation fails', async () => {
  const bad = await request(app).put('/users/1').send({});
  assert.equal(bad.status, 400);

  const fetched = await request(app).get('/users/1');
  assert.equal(fetched.status, 200);
  assert.deepEqual(fetched.body, {
    id: 1,
    name: 'Ada Lovelace',
    email: 'ada@example.com',
  });
});

test('PUT /users/:id ignores a client-supplied id', async () => {
  const res = await request(app).put('/users/1').send({ id: 50, name: 'X' });
  assert.equal(res.status, 200);
  assert.equal(res.body.id, 1);
  assert.equal(res.body.name, 'X');
});

test('GET /users/abc returns 404 for a non-numeric id', async () => {
  const res = await request(app).get('/users/abc');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('GET /users/0 returns 404', async () => {
  const res = await request(app).get('/users/0');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('GET /users/-1 returns 404', async () => {
  const res = await request(app).get('/users/-1');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('GET /users/1.5 returns 404 for a fractional id', async () => {
  const res = await request(app).get('/users/1.5');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('GET /users/99999999999999999999 returns 404 for a huge id', async () => {
  const res = await request(app).get('/users/99999999999999999999');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('PUT /users/abc returns 404 and leaves the seeded users unchanged', async () => {
  const res = await request(app).put('/users/abc').send({ name: 'X' });
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });

  const list = await request(app).get('/users');
  assert.equal(list.status, 200);
  assert.deepEqual(list.body, [
    { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
    { id: 2, name: 'Alan Turing', email: 'alan@example.com' },
  ]);
});

test('PUT /users/0 returns 404', async () => {
  const res = await request(app).put('/users/0').send({ name: 'X' });
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('PUT /users/-1 returns 404', async () => {
  const res = await request(app).put('/users/-1').send({ name: 'X' });
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'User not found' });
});

test('PUT /users/:id with only a name keeps the email and persists', async () => {
  const res = await request(app).put('/users/1').send({ name: 'Ada L.' });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Ada L.');
  assert.equal(res.body.email, 'ada@example.com');

  const fetched = await request(app).get('/users/1');
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.name, 'Ada L.');
  assert.equal(fetched.body.email, 'ada@example.com');
});

test('PUT /users/:id updates both name and email and persists', async () => {
  const res = await request(app)
    .put('/users/1')
    .send({ name: 'Ada L.', email: 'ada.l@example.com' });
  assert.equal(res.status, 200);
  assert.equal(res.body.id, 1);
  assert.equal(res.body.name, 'Ada L.');
  assert.equal(res.body.email, 'ada.l@example.com');

  const fetched = await request(app).get('/users/1');
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.name, 'Ada L.');
  assert.equal(fetched.body.email, 'ada.l@example.com');
});

test('PUT /users/:id returns 400 for a JSON array body', async () => {
  const res = await request(app).put('/users/1').send([]);
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name or email is required' });
});

test('POST /users returns 400 when no body is sent', async () => {
  const res = await request(app).post('/users');
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name and email are required' });
});

test('PUT /users/:id returns 400 when no body is sent', async () => {
  const res = await request(app).put('/users/1');
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { error: 'name or email is required' });
});

test('PUT /users/999 does not create a record', async () => {
  const res = await request(app).put('/users/999').send({ name: 'Nobody' });
  assert.equal(res.status, 404);

  const list = await request(app).get('/users');
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);

  const fetched = await request(app).get('/users/999');
  assert.equal(fetched.status, 404);
  assert.deepEqual(fetched.body, { error: 'User not found' });
});

test('POST /users does not consume an id when validation fails', async () => {
  const bad = await request(app).post('/users').send({ name: 'Grace Hopper' });
  assert.equal(bad.status, 400);

  const created = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  assert.equal(created.status, 201);
  assert.equal(created.body.id, 3);
});

test('GET /users lists a newly created user last', async () => {
  const created = await request(app)
    .post('/users')
    .send({ name: 'Grace Hopper', email: 'grace@example.com' });
  assert.equal(created.status, 201);

  const list = await request(app).get('/users');
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 3);
  assert.deepEqual(
    list.body.map((user) => user.id),
    [1, 2, 3]
  );
  assert.deepEqual(list.body[2], {
    id: 3,
    name: 'Grace Hopper',
    email: 'grace@example.com',
  });
});

test('GET /users returns exactly the seeded users', async () => {
  const res = await request(app).get('/users');
  assert.equal(res.status, 200);
  assert.deepStrictEqual(res.body, [
    { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
    { id: 2, name: 'Alan Turing', email: 'alan@example.com' },
  ]);
});

test('DELETE /users/1 returns 404 because the route is not defined', async () => {
  const res = await request(app).delete('/users/1');
  assert.equal(res.status, 404);
});

test('GET /nope returns 404 for an unknown route', async () => {
  const res = await request(app).get('/nope');
  assert.equal(res.status, 404);
});

test('POST /users returns 400 for a malformed JSON body', async () => {
  const res = await request(app)
    .post('/users')
    .set('Content-Type', 'application/json')
    .send('{bad');
  assert.equal(res.status, 400);
});
