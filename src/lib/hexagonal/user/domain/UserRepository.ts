import { IUser } from "./User";

export interface UserRepository {
  create(data: Omit<IUser, "id">): Promise<boolean>;
  findByEmail(email: string): Promise<IUser | null>;
}
