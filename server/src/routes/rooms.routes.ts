import { Router } from "express";
import * as joinDecisionController from "../controllers/joinDecision.controller";
import * as roomsController from "../controllers/rooms.controller";
import * as memberController from "../controllers/member.controller";
import * as roomSettingsController from "../controllers/roomSettings.controller";
import { requireAuth } from "../middleware/auth";
import { requireOnboarded } from "../middleware/onboarding";
import { joinCodeLimiter } from "../middleware/rateLimit";
import { validateBody, validateParams } from "../middleware/validate";
import {
  createRoomSchema,
  joinRoomSchema,
  roomIdParamSchema,
  roomRequestParamSchema,
  roomMemberParamSchema,
  updateRoomSchema,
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

router.delete(
  "/:roomId/members/:userId",
  validateParams(roomMemberParamSchema),
  memberController.remove,
);

router.post(
  "/:roomId/code/regenerate",
  validateParams(roomIdParamSchema),
  roomsController.regenerateCode,
);

router.patch(
  "/:roomId",
  validateParams(roomIdParamSchema),
  validateBody(updateRoomSchema),
  roomSettingsController.update,
);
router.delete(
  "/:roomId",
  validateParams(roomIdParamSchema),
  roomSettingsController.close,
);

export default router;
