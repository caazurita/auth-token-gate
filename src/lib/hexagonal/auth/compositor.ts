import { Login } from "./app/Login";
import { Register } from "./app/Register";
import { RotateNewToken } from "./app/RotateNewToken";

import { TokenRepository } from "./infrastructure/prisma/TokenRepository";
import { JwtValidatorAdapter } from "./infrastructure/JwtValidatorAdapter";
import { PasswordHasherAdapter } from "../auth/infrastructure/PasswordHasherAdapter";

import { PrismaUserRepository } from "../user";



// // ── Existing auth (JWT + Prisma) ──
const userRepository = new PrismaUserRepository();
const passwordHasher = new PasswordHasherAdapter();
const tokenRepository = new TokenRepository();
const jwtValidator = new JwtValidatorAdapter();
const rotateNewTokenService = new RotateNewToken(tokenRepository, jwtValidator);


// // -─ applications ──
export const registerHandler = new Register(userRepository, passwordHasher);
export const loginHandler = new Login(userRepository, passwordHasher, rotateNewTokenService);




