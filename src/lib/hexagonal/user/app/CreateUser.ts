import { PasswordEncryptor } from "../../auth/domain/PasswordEncryptor";
import { UserRepository } from "../domain/UserRepository";
import { IUser } from "../domain/User";
import { UserAlreadyExistsError } from "../../auth/domain/errors";

export class CreateUser {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordEncryptor: PasswordEncryptor,
  ) {}

  async run(data: { name: string; email: string; password: string }): Promise<boolean> {
    const currentUser = await this.userRepository.findByEmail(data.email);
    if (currentUser) {
      throw new UserAlreadyExistsError();
    }
    const hashPassword = await this.passwordEncryptor.encrypt(data.password);
    const user: Omit<IUser, "id"> = {
      name: data.name,
      email: data.email,
      password: hashPassword,
    };
    return this.userRepository.create(user);
  }
}
