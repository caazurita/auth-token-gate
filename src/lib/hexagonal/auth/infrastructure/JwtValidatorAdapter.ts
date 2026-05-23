import jwt, { JwtPayload, sign, verify, SignOptions } from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";

import { JwtValidator, ITokenPayload } from "../domain/JwtValidator";
import { JwtValidatorError } from "../domain/errors";

const JWT_SECRET = <string>process.env.JWT_SECRET;

export class JwtValidatorAdapter implements JwtValidator {
  async generateJWT(
    payload: Omit<ITokenPayload, "jti">,
    expiresIn: SignOptions["expiresIn"],
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const options: SignOptions = {
        expiresIn,
        jwtid: uuidv4(), // JTI — unique per token issuance
      };

      if (JWT_SECRET === undefined) {
        return reject(new JwtValidatorError('JWT_SECRET_NOT_SET'));
      }
      jwt.sign(payload, JWT_SECRET, options, (err, token) => {
        if (err || !token)
          return reject(err ?? new Error("Token signing failed"));
        resolve(token);
      });
    });
  }

  async verifyJWT(token: string): Promise<ITokenPayload & { iat: number; exp: number }> {
    return new Promise((resolve, reject) => {
      jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return reject(err);
        resolve(decoded as ITokenPayload & { iat: number; exp: number });
      });
    });
  }
}
