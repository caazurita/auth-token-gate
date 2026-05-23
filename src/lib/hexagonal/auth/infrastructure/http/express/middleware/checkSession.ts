import { NextFunction, Request, Response } from "express";
import { JwtValidatorAdapter } from "../../../JwtValidatorAdapter";
import { ITokenPayload } from "../../../../domain/JwtValidator";
import { ValidateRefreshToken } from "../../../../app/ValidateRefreshToken";
import { TokenRepository } from "../../../prisma/TokenRepository";
import { RotateNewToken } from "../../../../app/RotateNewToken";
import { v4 as uuidv4 } from "uuid";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.ENVIRONMENT === "production",
  sameSite: "strict" as const, // 'strict' > 'none' — use 'none' only if cross-site
  path: "/auth/refresh", // Scope cookie to refresh endpoint only
};

const jwtValidator = new JwtValidatorAdapter();
const tokenRepository = new TokenRepository();

const validateTokenService = new ValidateRefreshToken(tokenRepository);
const ratateNewTokenService = new RotateNewToken(tokenRepository, jwtValidator);

interface AuthenticatedRequest extends Request {
  user?: ITokenPayload;
}

export const checkSession = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers["authorization"];
  const refreshTokenId = req.cookies["refreshToken"];

  //1. No tokens provided
  if (!authHeader && !refreshTokenId) {
    return res.status(401).json({ error: "NO_TOKEN_PROVIDED" });
  }

  // 2. Try the access token
  if (authHeader) {
    const jwt = authHeader.split(" ").pop() ?? "";

    try {
      const decoded = (await jwtValidator.verifyJWT(jwt)) as ITokenPayload;
      req.user = decoded;
      return next();
    } catch (err: any) {
      // Any error other than expiry is an outright rejection
      if (err.name !== "TokenExpiredError") {
        return res.status(401).json({ error: "ACCESS_TOKEN_INVALID" });
      }
      // Expired → fall through to refresh flow below
    }
  }

  // ── 3. Access token expired or absent — try refresh token ─────────────────
  if (!refreshTokenId) {
    return res.status(401).json({ error: "NO_REFRESH_TOKEN_PROVIDED" });
  }

  try {
    // Validate from DB (checks existence, usedAt, expiry)
    const storedToken = await validateTokenService.run(refreshTokenId);
    // Rotate: mark old token used, issue new pair
    const newTokenId = uuidv4();

    const { accessToken, refreshToken, refreshExpiresAt } =
      await ratateNewTokenService.run(
        storedToken.userId,
        storedToken.familyId,
        newTokenId,
        storedToken.id,
      );

    // Set new refresh token cookie (scoped, httpOnly)
    res.cookie("refreshToken", refreshToken, {
      ...COOKIE_OPTIONS,
      expires: refreshExpiresAt,
    });

    // Return new access token — client must store in memory and retry
    return res.status(200).json({ accessToken });
  } catch (err: any) {
    // Clear the cookie regardless of error reason
    res.clearCookie("refreshToken", { path: "/auth/refresh" });

    if (err.message === "REFRESH_TOKEN_REUSE_DETECTED") {
      // Family has been nuked — attacker or stale client, force re-login
      return res.status(401).json({ error: "SESSION_COMPROMISED" });
    }

    return res.status(401).json({ error: "SESSION_NOT_VALID" });
  }
};

