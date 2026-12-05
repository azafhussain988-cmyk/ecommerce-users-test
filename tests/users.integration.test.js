const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');



const schema = fs.readFileSync(
  path.join(__dirname, '..', 'database', 'schema.sql'),
  'utf8'
);

// Every test run uses unique emails so runs never collide,
// and all test rows are removed again in afterAll (cleanup).
const testEmail = `test-${Date.now()}@example.com`;
const testUser = {
  name: 'Test User',
  email: testEmail,
  password: 'secret123',
};

beforeAll(async () => {
  // Make sure the table exists, even on a fresh database
  // (this is what GitHub Actions CI starts from).
  await pool.query(schema);
});

afterAll(async () => {
  // Clean up test data after execution.
  await pool.query(`DELETE FROM users WHERE email LIKE 'test-%@example.com'`);
  await pool.end();
});

describe('POST /users (integration, real PostgreSQL, no mocking)', () => {
  test('creates a user and stores it in the database', async () => {
    // 1. Call the API.
    const res = await request(app).post('/users').send(testUser);

    // 2. The API reports success.
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(testUser.email);
    expect(res.body.user.name).toBe(testUser.name);
    expect(res.body.user.id).toBeDefined();

    // 3. Verify directly in PostgreSQL that the row really exists.
    const dbResult = await pool.query(
      'SELECT id, name, email, password_hash FROM users WHERE email = $1',
      [testUser.email]
    );
    expect(dbResult.rowCount).toBe(1);
    expect(dbResult.rows[0].name).toBe(testUser.name);
    expect(dbResult.rows[0].email).toBe(testUser.email);

    // 4. The password must be stored hashed, never as plain text.
    expect(dbResult.rows[0].password_hash).not.toBe(testUser.password);
    expect(dbResult.rows[0].password_hash).toContain(':');
  });

  test('rejects a duplicate email with 409', async () => {
    const res = await request(app).post('/users').send(testUser);
    expect(res.status).toBe(409);
  });

  test('rejects a request with missing fields with 400', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'No Password', email: `test-${Date.now()}@example.com` });
    expect(res.status).toBe(400);
  });
});
