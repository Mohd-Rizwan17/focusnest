import { Router } from "express";
import * as roomsController from "../controllers/rooms.controller";
import { requireAuth } from "../middleware/auth";
import { requireOnboarded } from "../middleware/onboarding";
import { joinCodeLimiter } from "../middleware/rateLimit";
import { validateBody, validateParams } from "../middleware/validate";
import {
  createRoomSchema,
  joinRoomSchema,
  roomIdParamSchema,
} from "../validators/room";

const router = Router();

router.use(requireAuth, requireOnboarded);

router.post("/", validateBody(createRoomSchema), roomsController.create);
router.get("/", roomsController.listMine);
router.get("/public", roomsController.listPublic);
router.post(
  "/join",
  joinCodeLimiter,
  validateBody(joinRoomSchema),
  roomsController.join,
);
router.get(
  "/:roomId",
  validateParams(roomIdParamSchema),
  roomsController.getOne,
);
router.post(
  "/:roomId/leave",
  validateParams(roomIdParamSchema),
  roomsController.leave,
);

export default router;
