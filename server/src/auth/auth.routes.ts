import { authenticate } from "../middleware/auth.middleware";
import { Router } from "express";
import { AuthController } from "./auth.controller";
import { validateLogin, validateRegistration } from "../middleware/validation.middleware";

const router = Router();
const authController = new AuthController();

router.post("/register", validateRegistration, (req, res) =>
  authController.register(req, res)
);

router.post("/login", validateLogin, (req, res) =>
  authController.login(req, res)
);

router.get("/profile", authenticate, (req, res) => {
  res.json({
    message: "Welcome! You are authenticated.",
    user: (req as any).user,
  });
});

export default router;
