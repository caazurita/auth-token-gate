import { NextFunction, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { loginHandler, registerHandler } from "../../../compositor";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.ENVIRONMENT === "production",
  sameSite: "strict" as const,
  path: "/auth/refresh",
};

export class ExpressAuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, password } = req.body;
      const response = await registerHandler.run({ name, email, password });
      return res.json(response);
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const familyId = uuidv4();
      const newTokenId = uuidv4();

      const response = await loginHandler.run(
        { email, password },
        newTokenId,
        familyId,
      );

      res.cookie("refreshToken", response.refreshToken, {
        ...COOKIE_OPTIONS,
        expires: response.refreshExpiresAt,
      });

      return res.json({
        success: true,
        data: response,
      });
    } catch (error) {
      next(error);
    }
  }

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    return res.json({});
  }
}
