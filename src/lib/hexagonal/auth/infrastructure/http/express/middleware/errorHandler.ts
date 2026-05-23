import { NextFunction, Request, Response } from "express";
import { DomainError } from "../../../../domain/errors";

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (err instanceof DomainError) {
    const statusCode =
      err.name === "RefreshTokenReuseDetectedError" ? 401 : 400;
    return res.status(statusCode).json({ error: err.message });
  }
  console.error("Unexpected error:", err);
  return res.status(500).json({ error: "INTERNAL_SERVER_ERROR", message: err });
}
