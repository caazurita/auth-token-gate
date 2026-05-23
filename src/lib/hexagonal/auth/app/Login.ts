import { JwtValidator } from "../domain/JwtValidator";
import { PasswordEncryptor } from "../domain/PasswordEncryptor";
import { RefreshTokenRepository } from "../domain/RefreshTokenRepository";
import { RotateNewToken } from "./RotateNewToken";
import { InvalidCredentialsError } from "../domain/errors";
import { UserRepository } from "../../user";

export class Login {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordEncryptor: PasswordEncryptor,
    private readonly rotateNewToken: RotateNewToken,
  ) {}

  async run(
    data: { email: string; password: string },
    newTokenId: string,
    familyId: string,
  ) {
    const currentUser = await this.userRepository.findByEmail(data.email);
    if (!currentUser) {
      throw new InvalidCredentialsError();
    }
    const isValid = await this.passwordEncryptor.compare(
      data.password,
      currentUser.password,
    );
    if (!isValid) {
      throw new InvalidCredentialsError();
    }

    const { accessToken, refreshToken, refreshExpiresAt } =
      await this.rotateNewToken.run(currentUser.id as string, familyId, newTokenId);

    return {
      checkIn: currentUser,
      accessToken,
      refreshToken,
      refreshExpiresAt,
    };
  }
}
