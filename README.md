# E-commerce Users API — Integration Test + CI

Backend for an e-commerce platform where users register through one API:

```
POST /users  ->  Register a new user
```

Request body (JSON): `{ "name": "...", "email": "...", "password": "..." }`
Success: `201` with the created user. Duplicate email: `409`.
Missing fields: `400`. Passwords are hashed with scrypt before storage.

## Project structure

```
.
├── .github/workflows/test.yml   GitHub Actions CI workflow
├── database/schema.sql          users table definition
├── src/
│   ├── app.js                   Express app + POST /users route
│   ├── db.js                    PostgreSQL connection pool (pg)
│   └── server.js                entry point (npm start)
├── tests/
│   └── users.integration.test.js  integration test (no mocking)
├── .env.example
└── package.json
```

## Run it locally

You need PostgreSQL running and a database to test against:

```sql
CREATE DATABASE ecommerce_test;
```

Then:

```bash
npm install
npm test     # runs the integration test against PostgreSQL
npm start    # starts the API on http://localhost:3000
```

The database connection comes from `DATABASE_URL`
(default: `postgres://postgres:postgres@localhost:5432/ecommerce_test`).
See `.env.example`.

## The integration test

`tests/users.integration.test.js` uses Jest + Supertest with **no
mocking**: the request goes through Express into a real PostgreSQL
database. The test then queries the database directly to verify the
user row was stored (with a hashed password), and deletes all test
rows afterwards so the database is left clean.

## CI (GitHub Actions)

`.github/workflows/test.yml` runs on **every push**: it starts a
PostgreSQL 16 service container, installs dependencies with
`npm install`, and runs the test suite with `npm test`.
