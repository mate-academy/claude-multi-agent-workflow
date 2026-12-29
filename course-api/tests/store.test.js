const test = require('node:test');
const assert = require('node:assert');
const store = require('../db/store');

test.beforeEach(() => store.reset());

test('updateUser returns undefined for a missing id', () => {
  assert.equal(store.updateUser(999, { name: 'Nobody' }), undefined);
});

test('updateUser ignores undefined fields', () => {
  store.updateUser(1, { name: undefined, email: undefined });
  assert.deepStrictEqual(store.getUser(1), {
    id: 1,
    name: 'Ada Lovelace',
    email: 'ada@example.com',
  });
});

test('createUser assigns incrementing ids', () => {
  const first = store.createUser({
    name: 'Grace Hopper',
    email: 'grace@example.com',
  });
  const second = store.createUser({
    name: 'Katherine Johnson',
    email: 'katherine@example.com',
  });
  assert.equal(first.id, 3);
  assert.equal(second.id, 4);
});
