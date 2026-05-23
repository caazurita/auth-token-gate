# Auth Token Gate

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=fff)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-000?logo=express&logoColor=fff)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=fff)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=fff)](https://www.postgresql.org/)
[![JWT](https://img.shields.io/badge/JWT-000?logo=jsonwebtokens&logoColor=fff)](https://jwt.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A secure, production-ready authentication API built with TypeScript, Express, Prisma, and JWT. Implements **refresh token rotation** with **reuse detection** to protect against token theft.

## Features

- **User Registration** — Create an account with name, email, and hashed password
- **User Login** — Authenticate and receive an access token + refresh token
- **Access Token** — Short-lived JWT (15 min) for API authorization
- **Refresh Token** — Long-lived opaque token (30 days) stored in an httpOnly cookie, rotated on every use
- **Token Rotation** — Each refresh token is invalidated and replaced with a new pair on use
- **Reuse Detection** — If a stolen refresh token is used after the legitimate one, the entire session family is revoked
- **Session Validation Middleware** — Protects routes by verifying access tokens and falling back to refresh token rotation
- **Hexagonal Architecture** — Clean separation of domain, application, and infrastructure layers

## Architecture

The project follows **Hexagonal Architecture** (Ports & Adapters), keeping the domain logic framework-agnostic and testable.

```
src/lib/hexagonal/
├── auth/
│   ├── domain/          # Entities, ports (interfaces), errors
│   ├── app/             # Use cases (Login, Register, RotateNewToken, ValidateRefreshToken)
│   └── infrastructure/  # Adapters (JWT, bcrypt, Prisma, Express controller/middleware)
└── user/
    ├── domain/          # User entity, UserRepository port
    ├── app/             # CreateUser use case
    └── infrastructure/  # Prisma repository adapter
```

## Tech Stack

| Technology | Purpose |
|------------|---------|
| **TypeScript** | Type-safe development |
| **Express** | HTTP framework |
| **Prisma** | ORM + PostgreSQL |
| **jsonwebtoken** | JWT signing and verification |
| **bcryptjs** | Password hashing |
| **uuid** | Unique token ID generation |
| **cookie-parser** | Cookie parsing for refresh tokens |

## How It Works

### Authentication Flow

```
┌──────────┐     ┌─────────────┐     ┌──────────────┐
│  Client   │     │  Express    │     │  PostgreSQL  │
└────┬─────┘     └──────┬──────┘     └──────┬───────┘
     │                   │                   │
     │  POST /auth/login │                   │
     │  {email,password} │                   │
     ├──────────────────►│                   │
     │                   │  Find user        │
     │                   │  Compare password │
     │                   ├──────────────────►│
     │                   │◄──────────────────┤
     │                   │                   │
     │                   │  Create token pair│
     │                   │  - familyId (UUID)│
     │                   │  - refresh stored │
     │                   │  - JWT (15m)      │
     │                   │  - cookie httpOnly│
     │                   │                   │
     │  {accessToken}    │                   │
     │◄──────────────────┤                   │
     │  Set-Cookie:      │                   │
     │  refreshToken     │                   │
```

### Token Refresh & Rotation

When the access token expires, the client includes the refresh token cookie. The server:

1. Validates the refresh token exists in the database
2. Checks it hasn't been used yet (`usedAt === null`)
3. Checks it hasn't expired
4. Marks the old refresh token as **used** (`usedAt = new Date()`)
5. Creates a **new** refresh token in the same `familyId`
6. Issues a **new access token** (15 min)
7. Returns the new access token to the client
8. Sets a new httpOnly cookie with the rotated refresh token

### Reuse Detection (Security)

If an attacker steals a refresh token and uses it *after* the legitimate client has already rotated it, the server detects that the old token has `usedAt !== null`. It then **deletes all tokens** in that `familyId`, invalidating the entire session. The client receives a `SESSION_COMPROMISED` error and must re-authenticate.

## Prerequisites

- Node.js >= 18
- PostgreSQL database

## Setup

```bash
# 1. Clone the repository
git clone https://github.com/your-username/auth-token-gate.git
cd auth-token-gate

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env with your values

# 4. Run database migrations
npx prisma migrate deploy

# 5. Start the development server
npm run dev
```

## Environment Variables

```env
# Server
PORT=3000

# PostgreSQL connection string
DATABASE_URL=postgresql://user:password@localhost:5432/auth_token_gate

# JWT secret (use a strong random string)
JWT_SECRET=your-super-secret-key-change-in-production

# Application environment
ENVIRONMENT=development
```

> **⚠️ Never commit secrets.** The `.env` file is already in `.gitignore`.

## API Endpoints

### `POST /auth/register`

Create a new user account.

```json
// Request
{ "name": "John", "email": "john@example.com", "password": "securepass123" }

// Response 200
true
```

### `POST /auth/login`

Authenticate and receive tokens.

```json
// Request
{ "email": "john@example.com", "password": "securepass123" }

// Response 200
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "email": "john@example.com", "name": "John" },
    "accessToken": "eyJhbGci...",
    "refreshToken": "uuid",
    "refreshExpiresAt": "2026-06-22T..."
  }
}
// Set-Cookie: refreshToken=<uuid>; HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh
```

### `GET /validate-session`

Protected route — validates the current session. Requires either:

- `Authorization: Bearer <accessToken>` header, or
- `refreshToken` cookie (when access token is expired)

```json
// Response 200 (valid access token)
{ "success": true, "message": "Session is valid", "user": { "userId": "uuid", "familyId": "uuid" } }

// Response 200 (expired access token → rotated refresh token)
{ "accessToken": "eyJhbGci..." }

// Response 401
{ "error": "NO_TOKEN_PROVIDED" }
{ "error": "SESSION_NOT_VALID" }
{ "error": "SESSION_COMPROMISED" }
```

## Error Codes

| Error Code | HTTP Status | Description |
|---|---|---|
| `USER_ALREADY_EXISTS` | 400 | Email already registered |
| `INVALID_CREDENTIALS` | 400 | Wrong email or password |
| `ERROR_REGISTER_USER` | 400 | Registration failed |
| `REFRESH_TOKEN_INVALID` | 401 | Token not found in database |
| `REFRESH_TOKEN_EXPIRED` | 401 | Token past its expiry |
| `REFRESH_TOKEN_REUSE_DETECTED` | 401 | Token already used — session nuked |
| `SESSION_COMPROMISED` | 401 | Token reuse detected — re-login required |
| `SESSION_NOT_VALID` | 401 | Session cannot be validated |
| `NO_TOKEN_PROVIDED` | 401 | No auth header or cookie |
| `ACCESS_TOKEN_INVALID` | 401 | JWT malformed or bad signature |
| `INTERNAL_SERVER_ERROR` | 500 | Unexpected server error |

## Project Structure

```
auth-token-gate/
├── prisma/
│   ├── schema.prisma              # Database schema
│   └── migrations/                # Database migrations
├── src/
│   ├── app.ts                     # Express app entry point
│   ├── routes/
│   │   ├── index.ts               # Router mounting
│   │   └── auth.ts                # Auth routes
│   └── lib/hexagonal/
│       ├── compositionRoot.ts     # Dependency injection wiring
│       ├── auth/
│       │   ├── index.ts           # Public API exports
│       │   ├── domain/
│       │   │   ├── errors.ts
│       │   │   ├── JwtValidator.ts
│       │   │   ├── PasswordEncryptor.ts
│       │   │   ├── RefreshToken.ts
│       │   │   └── RefreshTokenRepository.ts
│       │   ├── app/
│       │   │   ├── Login.ts
│       │   │   ├── Register.ts
│       │   │   ├── RotateNewToken.ts
│       │   │   └── ValidateRefreshToken.ts
│       │   └── infrastructure/
│       │       ├── PasswordHasherAdapter.ts
│       │       ├── JwtValidatorAdapter.ts
│       │       ├── prisma/TokenRepository.ts
│       │       └── http/express/
│       │           ├── ExpressAuthController.ts
│       │           └── middleware/
│       │               ├── checkSession.ts
│       │               └── errorHandler.ts
│       └── user/
│           ├── index.ts
│           ├── domain/
│           │   ├── Auth.ts
│           │   ├── User.ts
│           │   └── UserRepository.ts
│           ├── app/CreateUser.ts
│           └── infrastructure/prisma/
│               ├── client.ts
│               └── PrismaUserRepository.ts
└── tsconfig.json
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server with hot-reload (nodemon) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled production build |

## Security Considerations

- Passwords are hashed with **bcrypt** (10 salt rounds)
- Access tokens are **short-lived** (15 minutes) — reduce theft window
- Refresh tokens are **opaque** UUIDs stored in `httpOnly`, `SameSite=Strict` cookies — not accessible to JavaScript
- **Token rotation** ensures each refresh token is single-use
- **Reuse detection** nukes the entire session family on detection of token theft
- Production deployments should enforce **HTTPS** (`secure: true` on cookies)

## License

ISC
