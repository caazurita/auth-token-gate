import { Request, Response, Router } from "express";
import { authController } from "../lib/hexagonal/compositionRoot";
import { checkSession } from "../lib/hexagonal/auth/infrastructure/http/express/middleware/checkSession";
import { errorHandler } from "../lib/hexagonal/auth/infrastructure/http/express/middleware/errorHandler";
import { ITokenPayload } from "../lib/hexagonal/auth";

const router = Router();
interface AuthenticatedRequest extends Request {
  user?: ITokenPayload;
}

// ── JWT auth routes ──
router.post("/login", authController.login.bind(authController), errorHandler);
router.post(
  "/register",
  authController.register.bind(authController),
  errorHandler,
);

// ── Logout route ──
// router.post("/logout", authController.logout.bind(authController));

// This route is just for testing session validation
router.get("/validate-session", checkSession, (req: AuthenticatedRequest, res: Response) => {
  res.json({ success: true, message: "Session is valid", user: req.user });
});

export default router;
