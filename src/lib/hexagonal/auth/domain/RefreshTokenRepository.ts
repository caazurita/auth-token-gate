import { IRefreshToken } from "./RefreshToken";

export interface RefreshTokenRepository {
  findById(id: string): Promise<IRefreshToken | null>;
  update(tokenId: string, data: Partial<IRefreshToken>): Promise<boolean>;
  create(data: IRefreshToken): Promise<boolean>;
  deleteMany(familyId: string): Promise<boolean>;
}
