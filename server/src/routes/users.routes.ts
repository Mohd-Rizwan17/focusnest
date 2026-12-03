import { Router } from "express";
import * as usersController from "../controllers/users.controller";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/me", requireAuth, usersController.me);

export default router;
