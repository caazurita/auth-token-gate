export interface ITokenPayload {
  userId: string;
  familyId: string;
  jti?: string;
  iat?: number;
  exp?: number;
}

export interface JwtValidator {
  generateJWT(
    payload: Omit<ITokenPayload, "jti" | "iat" | "exp">,
    expiresIn: any,
  ): Promise<string>;
  verifyJWT(jwt: string): Promise<ITokenPayload & { iat: number; exp: number }>;
}
