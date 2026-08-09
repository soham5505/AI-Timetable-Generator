import { authenticate } from "../middleware/auth.middleware";
import { Router } from "express";
import { AuthController } from "./auth.controller";

const router = Router();
const authController = new AuthController();

router.post("/register", (req, res) =>
  authController.register(req, res)
);

router.post("/login", (req, res) =>
  authController.login(req, res)
);

router.get("/profile", authenticate, (req, res) => {
  res.json({
    message: "Welcome! You are authenticated.",
    user: (req as any).user,
  });
});

export default router;