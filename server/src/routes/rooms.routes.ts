import { Router } from "express";
import * as joinDecisionController from "../controllers/joinDecision.controller";
import * as roomsController from "../controllers/rooms.controller";
import { requireAuth } from "../middleware/auth";
import { requireOnboarded } from "../middleware/onboarding";
import { joinCodeLimiter } from "../middleware/rateLimit";
import { validateBody, validateParams } from "../middleware/validate";
import {
  createRoomSchema,
  joinRoomSchema,
  roomIdParamSchema,
  roomRequestParamSchema,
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

router.get(
  "/:roomId/join-requests",
  validateParams(roomIdParamSchema),
  joinDecisionController.list,
);
router.post(
  "/:roomId/join-requests/:requestId/accept",
  validateParams(roomRequestParamSchema),
  joinDecisionController.accept,
);
router.post(
  "/:roomId/join-requests/:requestId/decline",
  validateParams(roomRequestParamSchema),
  joinDecisionController.decline,
);

export default router;
