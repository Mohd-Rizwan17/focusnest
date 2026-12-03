import { Router } from "express";
import { globalLimiter } from "../middleware/rateLimit";
import authRoutes from "./auth.routes";
import usersRoutes from "./users.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok", time: Date.now() } });
});

router.use(globalLimiter);
router.use("/auth", authRoutes);
router.use("/users", usersRoutes);

export default router;
