import { IAuth } from "./Auth";

export interface IUser extends IAuth {
  id?: string;
  name: string;
}
