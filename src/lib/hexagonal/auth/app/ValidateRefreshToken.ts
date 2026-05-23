import { RefreshTokenRepository } from "../domain/RefreshTokenRepository";
import {
  RefreshTokenInvalidError,
  RefreshTokenReuseDetectedError,
  RefreshTokenExpiredError,
} from "../domain/errors";

export class ValidateRefreshToken {
  constructor(
    private readonly refreshTokenRepository: RefreshTokenRepository,
  ) {}

  async run(tokenId: string) {
    const token = await this.refreshTokenRepository.findById(tokenId);
    if (!token) {
      throw new RefreshTokenInvalidError();
    }
    if (token.usedAt !== null) {
      await this.refreshTokenRepository.deleteMany(token.familyId);
      throw new RefreshTokenReuseDetectedError();
    }
    if (token.expiresAt < new Date()) {
      throw new RefreshTokenExpiredError();
    }

    return token;
  }
}
