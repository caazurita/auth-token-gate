import { Router } from "express";
import { authRouter } from "../lib/hexagonal/compositionRoot";
import { checkSession } from "../lib/hexagonal/compositionRoot";

let router = Router();
router.use("/auth", authRouter);
router.use("/auth/check-session", checkSession);

export default router;
