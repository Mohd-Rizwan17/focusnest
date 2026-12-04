import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { authLimiter } from "../middleware/rateLimit";
import { validateBody } from "../middleware/validate";
import { loginSchema, signupSchema } from "../validators/auth";

const router = Router();

router.post(
  "/signup",
  authLimiter,
  validateBody(signupSchema),
  authController.signup,
);
router.post(
  "/login",
  authLimiter,
  validateBody(loginSchema),
  authController.login,
);
router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);
router.get(
  "/username-available",
  authLimiter,
  authController.usernameAvailable,
);

export default router;
