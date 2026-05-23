import { ExpressAuthController } from "./auth/infrastructure/http/express/ExpressAuthController";
import { Login } from "./auth/app/Login";
import { RotateNewToken } from "./auth/app/RotateNewToken";
import { PrismaUserRepository } from "./user/infrastructure/prisma/PrismaUserRepository";
import { TokenRepository } from "./auth/infrastructure/prisma/TokenRepository";
import { PasswordHasherAdapter } from "./auth/infrastructure/PasswordHasherAdapter";
import { JwtValidatorAdapter } from "./auth/infrastructure/JwtValidatorAdapter";
import { Register } from "./auth";


// ── Existing auth (JWT + Prisma) ──
const userRepository = new PrismaUserRepository();
const tokenRepository = new TokenRepository();
const passwordHasher = new PasswordHasherAdapter();
const jwtValidator = new JwtValidatorAdapter();

const rotateNewTokenService = new RotateNewToken(tokenRepository, jwtValidator);
const registerService = new Register(userRepository, passwordHasher);
const loginService = new Login(userRepository, passwordHasher, rotateNewTokenService);

export const authController = new ExpressAuthController(
  registerService,
  loginService,
);



