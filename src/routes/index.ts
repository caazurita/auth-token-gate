import { Router } from "express";
import { authRouter } from "../lib/hexagonal/compositionRoot";

let router = Router();
router.use("/auth", authRouter);

export default router;
