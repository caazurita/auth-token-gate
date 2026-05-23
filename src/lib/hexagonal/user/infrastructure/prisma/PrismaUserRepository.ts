import { IUser } from "../../domain/User";
import { UserRepository } from "../../domain/UserRepository";
import { prisma } from "../prisma/client";

export class PrismaUserRepository implements UserRepository {
  async create(data: Omit<IUser, "id">): Promise<boolean> {
    await prisma.user.create({ data });
    return true;
  }

  async findByEmail(email: string): Promise<IUser | null> {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name || "",
      password: user.password,
    };
  }
}
