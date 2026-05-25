# Auth Token Gate

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=fff)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-000?logo=express&logoColor=fff)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=fff)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=fff)](https://www.postgresql.org/)
[![JWT](https://img.shields.io/badge/JWT-000?logo=jsonwebtokens&logoColor=fff)](https://jwt.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A **pluggable authentication library**. Drop it into any Express server to get secure, production-ready auth with **refresh token rotation** and **reuse detection**.

```ts
import { authRouter } from "auth-token-gate";
import express from "express";

const app = express();
app.use("/auth", authRouter); // ← ready to use
```

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [How It Works](#how-it-works)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API](#api)
- [Integration](#integration)
- [Error Codes](#error-codes)
- [Project Structure](#project-structure)
- [Security](#security)
- [License](#license)

---

## Features

- **User Registration** — Create accounts with name, email, and bcrypt-hashed password
- **User Login** — Authenticate and receive an access token + refresh token pair
- **Access Token** — Short-lived JWT (15 min) for API authorization
- **Refresh Token** — Long-lived opaque UUID (30 days) stored in an httpOnly cookie, rotated on every use
- **Token Rotation** — Each refresh token is invalidated and replaced with a new pair after use
- **Reuse Detection** — If a stolen refresh token is used after the legitimate one, the entire session family is revoked
- **Session Validation Middleware** — Protect any route by verifying the access token, with automatic fallback to refresh token rotation
- **Hexagonal Architecture** — Domain logic is fully decoupled from Express, Prisma, JWT libraries, and bcrypt. Swap any adapter without touching business rules.

---

## Architecture

The project follows **Hexagonal Architecture** (Ports & Adapters). The domain and application layers know nothing about Express, Prisma, or any external framework — they only depend on interfaces (ports). Concrete implementations (adapters) are injected at runtime.

```
src/lib/hexagonal/auth/
├── domain/           # Entities, ports, errors (zero dependencies)
│   ├── JwtValidator.ts
│   ├── PasswordEncryptor.ts
│   ├── RefreshToken.ts
│   ├── RefreshTokenRepository.ts
│   └── errors.ts
├── app/             # Use cases (pure business logic)
│   ├── Login.ts
│   ├── Register.ts
│   ├── RotateNewToken.ts
│   └── ValidateRefreshToken.ts
├── infrastructure/  # Adapters (framework-specific)
│   ├── PasswordHasherAdapter.ts       # bcrypt
│   ├── JwtValidatorAdapter.ts         # jsonwebtoken
│   ├── prisma/TokenRepository.ts      # Prisma
│   └── http/express/
│       ├── ExpressAuthRouter.ts       # Ready-to-mount Router
│       ├── ExpressAuthController.ts
│       └── middleware/
│           ├── checkSession.ts
│           └── errorHandler.ts
└── compositor.ts   # Dependency injection wiring
```

The **user** module follows the same pattern:

```
src/lib/hexagonal/user/
├── domain/
│   ├── Auth.ts
│   ├── User.ts
│   └── UserRepository.ts
├── app/CreateUser.ts
└── infrastructure/prisma/
    ├── client.ts
    └── PrismaUserRepository.ts
```

---

## Tech Stack

| Technology | Role |
|---|---|
| **TypeScript** | Type-safe development |
| **Express** | HTTP framework |
| **Prisma** | ORM + PostgreSQL |
| **jsonwebtoken** | JWT signing / verification |
| **bcryptjs** | Password hashing |
| **uuid** | Unique token ID generation |
| **cookie-parser** | Parse httpOnly refresh token cookies |

---

## How It Works

### Authentication Flow

```
Client                  Express + Auth Token Gate          PostgreSQL
  │                           │                              │
  │  POST /auth/login         │                              │
  │  {email, password}        │                              │
  ├──────────────────────────►│                              │
  │                           │  Find user by email          │
  │                           ├─────────────────────────────►│
  │                           │◄─────────────────────────────┤
  │                           │                              │
  │                           │  Compare password (bcrypt)   │
  │                           │  Generate token pair         │
  │                           │   • familyId (UUID)          │
  │                           │   • store refresh token      │
  │                           │   • JWT access token (15m)   │
  │                           │   • httpOnly cookie          │
  │                           │                              │
  │  { accessToken }          │                              │
  │◄──────────────────────────┤                              │
  │  Set-Cookie: refreshToken │                              │
```

### Token Refresh & Rotation

When the access token expires, the client includes the `refreshToken` cookie. On any request protected by the `checkSession` middleware:

1. The middleware checks the `Authorization` header for a valid access token.
2. If the access token is **valid**, the request proceeds immediately.
3. If the access token is **expired** (or missing), the middleware reads the `refreshToken` cookie.
4. It validates the refresh token exists in the database, is unused (`usedAt IS NULL`), and is not expired.
5. It **marks the old refresh token as used** (`usedAt = NOW()`).
6. It creates a **new refresh token** in the same `familyId`.
7. It generates a **new access token** (15 min TTL).
8. It sets a **new httpOnly cookie** with the rotated refresh token.
9. It returns the **new access token** to the client so it can retry the original request.

### Reuse Detection

If an attacker steals a refresh token and uses it *after* the legitimate client has already rotated it, the server detects that `usedAt` is not null. It then **deletes every token** in that `familyId`, invalidating the entire session. The client receives a `SESSION_COMPROMISED` error and must log in again.

---

## Getting Started

### Prerequisites

- Node.js >= 18
- PostgreSQL database
- An Express project (or create one)

### Installation

```bash
npm install auth-token-gate
```

### Setup

```bash
# 1. Add the Prisma schema to your project
npx prisma migrate dev --name init

# 2. Set environment variables
# See "Environment Variables" below

# 3. Import and mount the auth router (see "Integration")
```

### Database

Run the Prisma migrations to create the `User` and `RefreshToken` tables:

```bash
npx prisma migrate deploy
```

---

## Environment Variables

```env
# PostgreSQL connection string (required)
DATABASE_URL=postgresql://user:password@localhost:5432/auth_token_gate

# JWT signing secret (required — use a strong random string)
JWT_SECRET=your-super-secret-key-change-in-production

# Application environment (optional, defaults to development)
ENVIRONMENT=development
```

> **Never commit secrets.** `.env` files are already in `.gitignore`.

---

## API

All routes are mounted under the prefix you choose (e.g., `/auth`).

### `POST /auth/register`

Create a new user account.

```json
// Request body
{ "name": "John", "email": "john@example.com", "password": "securepass123" }

// Response 200
true
```

### `POST /auth/login`

Authenticate and receive tokens.

```json
// Request body
{ "email": "john@example.com", "password": "securepass123" }

// Response 200
{
  "success": true,
  "data": {
    "user": { "id": "...", "email": "john@example.com", "name": "John" },
    "accessToken": "eyJhbGci...",
    "refreshToken": "uuid",
    "refreshExpiresAt": "2026-06-22T..."
  }
}
// Set-Cookie: refreshToken=<uuid>; HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh
```

### `GET /auth/validate-session`

Protected endpoint — validates the current session. Requires either:

- `Authorization: Bearer <accessToken>`, or
- `refreshToken` cookie (when the access token is expired)

```json
// Response 200 — valid access token
{ "success": true, "message": "Session is valid", "user": { "userId": "...", "familyId": "..." } }

// Response 200 — access token expired, refresh token rotated
{ "accessToken": "eyJhbGci..." }

// Response 401 — various errors
{ "error": "NO_TOKEN_PROVIDED" }
{ "error": "SESSION_NOT_VALID" }
{ "error": "SESSION_COMPROMISED" }
```

---

## Integration

### Minimal setup

```ts
import express from "express";
import cookieParser from "cookie-parser";
import { authRouter } from "../lib/hexagonal/compositionRoot";

const app = express();

app.use(cookieParser());
app.use(express.json());
app.use("/auth", authRouter);            // ← mounts /auth/login, /auth/register, /auth/validate-session

app.listen(3000);
```

### Protecting your own routes

Use the `checkSession` middleware to protect any endpoint:

```ts
import { Router } from "express";
import { checkSession } from "../lib/hexagonal/compositionRoot";

const router = Router();

router.get("/profile", checkSession, (req, res) => {
  // req.user is available when authenticated
  res.json({ user: req.user });
});
```

The middleware automatically handles:

- Access token validation from the `Authorization` header
- Transparent refresh token rotation when the access token expires
- Session revocation on reuse detection

---

## Error Codes

| Code | Status | Meaning |
|---|---|---|
| `USER_ALREADY_EXISTS` | 400 | Email is already registered |
| `INVALID_CREDENTIALS` | 400 | Wrong email or password |
| `ERROR_REGISTER_USER` | 400 | Registration failed |
| `REFRESH_TOKEN_INVALID` | 401 | Token not found in database |
| `REFRESH_TOKEN_EXPIRED` | 401 | Token has expired |
| `REFRESH_TOKEN_REUSE_DETECTED` | 401 | Token already used — family deleted |
| `SESSION_COMPROMISED` | 401 | Session invalidated due to reuse |
| `SESSION_NOT_VALID` | 401 | Cannot validate session |
| `NO_TOKEN_PROVIDED` | 401 | No auth header or cookie |
| `ACCESS_TOKEN_INVALID` | 401 | JWT malformed or bad signature |
| `INTERNAL_SERVER_ERROR` | 500 | Unexpected server error |

---

## Project Structure

```
auth-token-gate/
├── prisma/
│   ├── schema.prisma                    # User + RefreshToken models
│   └── migrations/                      # Database migrations
├── src/
│   ├── app.ts                           # Example Express server (demo)
│   ├── routes/
│   │   └── index.ts                     # Example route mounting
│   └── lib/hexagonal/
│       ├── compositionRoot.ts           # Public entry point (exports authRouter)
│       ├── auth/
│       │   ├── index.ts                 # Public API exports
│       │   ├── domain/                  # Entities, ports, errors
│       │   ├── app/                     # Use cases
│       │   ├── infrastructure/          # Adapters (Express, Prisma, JWT, bcrypt)
│       │   └── compositor.ts            # DI wiring
│       └── user/
│           ├── index.ts                 # Public API exports
│           ├── domain/                  # User entity + repository port
│           ├── app/                     # CreateUser use case
│           └── infrastructure/          # Prisma adapter
├── tsconfig.json
└── package.json
```

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start demo server with hot-reload |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled demo |

---

## Security

- **Passwords** are hashed with bcrypt (10 salt rounds)
- **Access tokens** are short-lived (15 minutes) to reduce the theft window
- **Refresh tokens** are opaque UUIDs stored in `httpOnly`, `SameSite=Strict` cookies — inaccessible to JavaScript
- **Token rotation** ensures each refresh token is single-use
- **Reuse detection** nukes the entire session family when token theft is detected
- **HTTPS** is required in production (`secure: true` on cookies when `ENVIRONMENT=production`)

---

## License

MIT
