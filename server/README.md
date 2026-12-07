# Info Shoppee API

Express API foundation for the Info Shoppee modular monolith.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `MONGODB_URI` and a random `JWT_SECRET` of at least 32 characters.
3. Set a dedicated `ADMIN_EMAIL` and an `ADMIN_PASSWORD` of at least 8 characters.
4. From `server/`, run `npm install`, then `npm run seed:admin` to create the admin account.
5. Start the API with `npm run dev`.

Public registration always creates a `customer`; it rejects a `role` property.
Admin credentials are never registered through the public endpoint. The seed command
hashes the environment password and creates/updates only an existing admin account.
If `ADMIN_EMAIL` already belongs to a customer, provisioning fails without changing
that account. Admin then signs in through the regular `/api/v1/auth/login` endpoint.

The server listens on port `5000` by default. `GET /api/v1/health` is the liveness
endpoint. Authentication routes are rate-limited when they are added.

## Commands

- `npm run dev` starts the API with Node watch mode.
- `npm start` starts the API.
- `npm test` runs the API tests.

Successful responses use `{ success, message, data, meta }`; errors use
`{ success, message, errors }`. Request schemas should be validated with the
shared `validateRequest` middleware; parsed values are exposed on `req.validated`.
Requests are logged as JSON lines and include an `X-Request-ID` response header.

## Backend layers

Feature modules follow this dependency direction:

```text
routes -> controllers -> services -> Mongoose models
```

- `routes/` declares endpoint paths, authentication/role middleware, and Zod request schemas.
- `controllers/` translates validated Express request data into service calls and formats HTTP responses.
- `services/` owns persistence and business workflows; services use `models/`.
- `models/` defines Mongoose schemas and persistence constraints.

Keep database queries and business rules out of routes and controllers. Cross-cutting
response formatting lives in `utils/apiResponse.js`; errors flow to the central
`middleware/errorHandler.js`.
