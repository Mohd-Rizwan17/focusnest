import { Router } from "express";
import * as usersController from "../controllers/users.controller";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { onboardingSchema } from "../validators/onboarding";

const router = Router();

router.get("/me", requireAuth, usersController.me);
router.patch(
  "/me/onboarding",
  requireAuth,
  validateBody(onboardingSchema),
  usersController.updateOnboarding,
);

export default router;
