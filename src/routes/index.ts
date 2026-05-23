import { Router } from "express";
import auth from "./auth";

let router = Router();
router.get("/", (req, res) => {
  res.json({ message: "Welcome to the Auth Token Gate API" });
});
router.use("/auth", auth);

export default router;
