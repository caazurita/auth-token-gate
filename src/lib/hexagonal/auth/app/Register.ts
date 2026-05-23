import { IUser, UserRepository } from "../../user";
import { RegisterUserError, UserAlreadyExistsError } from "../domain/errors";
import { PasswordEncryptor } from "../domain/PasswordEncryptor";

export class Register {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordEncryptor: PasswordEncryptor,
  ) {}

  async run(data: {
    name: string;
    email: string;
    password: string;
  }): Promise<boolean> {
    try {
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
      return await this.userRepository.create(user);
    } catch (error) {
      if (error instanceof UserAlreadyExistsError) {
        throw error;
      }
      throw new RegisterUserError();
    }
  }
}
