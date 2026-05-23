import { prisma } from "../../../user/infrastructure/prisma/client";
import { IRefreshToken } from "../../domain/RefreshToken";
import { RefreshTokenRepository } from "../../domain/RefreshTokenRepository";

export class TokenRepository implements RefreshTokenRepository {
  async findById(id: string): Promise<IRefreshToken | null> {
    const res = await prisma.refreshToken.findUnique({ where: { id } });
    return res;
  }

  async update(tokenId: string, data: Partial<IRefreshToken>): Promise<boolean> {
    await prisma.refreshToken.update({
      where: { id: tokenId },
      data,
    });
    return true;
  }

  async create(data: IRefreshToken): Promise<boolean> {
    await prisma.refreshToken.create({ data });
    return true;
  }

  async deleteMany(familyId: string): Promise<boolean> {
    await prisma.refreshToken.deleteMany({
      where: { familyId },
    });
    return true;
  }
}
