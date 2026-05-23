import { JwtValidator } from "../domain/JwtValidator";
import { RefreshTokenRepository } from "../domain/RefreshTokenRepository";
import { RefreshTokenReuseDetectedError } from "../domain/errors";

const REFRESH_TOKEN_TTL_DAYS = 30;
const ACCESS_TOKEN_TTL = "15m";

export class RotateNewToken {
  constructor(
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly jwtService: JwtValidator,
  ) {}

  async run(
    userId: string,
    familyId: string,
    newTokenId: string,
    oldTokenId?: string,
  ) {
    if (oldTokenId) {
      const existing = await this.refreshTokenRepository.findById(oldTokenId);
      if (!existing || existing.usedAt !== null) {
        await this.refreshTokenRepository.deleteMany(familyId);
        throw new RefreshTokenReuseDetectedError();
      }

      await this.refreshTokenRepository.update(oldTokenId, {
        usedAt: new Date(),
      });
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);

    await this.refreshTokenRepository.create({
      id: newTokenId,
      userId,
      familyId,
      expiresAt,
      usedAt: null,
    });

    const accessToken = await this.jwtService.generateJWT(
      { userId, familyId },
      ACCESS_TOKEN_TTL,
    );

    return {
      accessToken,
      refreshToken: newTokenId,
      refreshExpiresAt: expiresAt,
    };
  }
}
