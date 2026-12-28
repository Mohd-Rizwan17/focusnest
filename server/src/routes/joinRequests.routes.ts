import { Router } from "express";
import * as roomsController from "../controllers/rooms.controller";
import { requireAuth } from "../middleware/auth";
import { requireOnboarded } from "../middleware/onboarding";
import { validateParams } from "../middleware/validate";
import { requestIdParamSchema } from "../validators/room";

const router = Router();

router.use(requireAuth, requireOnboarded);

router.delete(
  "/:requestId",
  validateParams(requestIdParamSchema),
  roomsController.cancelJoinRequest,
);

export default router;
