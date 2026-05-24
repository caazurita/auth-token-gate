import { Request, Response, Router } from "express";
import { errorHandler } from "./middleware/errorHandler";
import { checkSession } from "./middleware/checkSession";
import { ExpressAuthController as authController } from "./ExpressAuthController";
import { ITokenPayload } from "../../..";

const router = Router();
const controller = new authController();
interface AuthenticatedRequest extends Request {
  user?: ITokenPayload;
}

// ── Welcome route ──
router.get("/", (req, res) => {
  res.json({ message: "Welcome to the Auth Token Gate API" });
});

// ── JWT auth routes ──
router.post("/login", controller.login, errorHandler);
router.post("/register", controller.register, errorHandler);

// ── Logout route ──
// router.post("/logout", controller.logout.bind(controller));

// This route is just for testing session validation
router.get(
  "/validate-session",
  checkSession,
  (req: AuthenticatedRequest, res: Response) => {
    res.json({ success: true, message: "Session is valid", user: req.user });
  },
);

export default router;
